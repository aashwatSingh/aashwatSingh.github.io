"""Read PDF pages as words with positions, and find numbered form lines on them.

LineCheck only trusts what is printed on the page. Everything here works on the word stream
PyMuPDF returns from page.get_text("words"): each word with its bounding box. The form, the tax
year and whether a page is amended are read from the page header, never from a file name.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from functools import cached_property
from pathlib import Path

import pymupdf

HEADER_BOTTOM = 120.0  # points from the top: the header band holds the form title, year and version
LINE_X_MAX = 72.0      # line numbers sit in the left margin
AMOUNT_X_MIN = 450.0   # amounts sit in the right-hand column
ROW_TOLERANCE = 3.5    # words whose vertical centres are this close share a row
FOOTER_MARGIN = 45.0   # points from the bottom: footer text there is never a form line

MAX_BYTES = 25_000_000  # refuse PDFs bigger than this rather than parse them
MAX_PAGES = 200

# Most specific first: "Schedule D (Form 1040)" also contains "Form 1040".
FORMS: list[tuple[str, str]] = [
    ("carryover_worksheet", "Capital Loss Carryover Worksheet"),
    ("schedule_d", "Schedule D (Form 1040)"),
    ("form_1040x", "Form 1040-X"),
    ("form_1099b", "Form 1099-B"),
    ("form_1040", "Form 1040"),
]
FORM_NAMES = dict(FORMS)
# A title only counts as a whole phrase: "Form 1040" must not match "Form 1040-SR" or "Form 1040-NR".
FORM_TITLES = [(key, re.compile(rf"(?<![\w-]){re.escape(title)}(?![\w-])")) for key, title in FORMS]

LINE_ID = re.compile(r"^\d{1,2}[a-z]?$")
NUMBER = r"(?:\d{1,3}(?:,\d{3})+|\d+)"  # 1,200 or 1200, never 1,20 or a bare comma
AMOUNT = re.compile(rf"^(?:\((?P<paren>{NUMBER})\)|(?P<minus>-)?(?P<plain>{NUMBER}))$")
PREPARED = re.compile(r"Prepared (\d{4}-\d{2}-\d{2})")
AMENDED = re.compile(r"(?<!\bnot )\bamended\b", re.IGNORECASE)


def parse_amount(text: str) -> int | None:
    """Parse an amount as printed on a return. A blank box and -0- are zero; (1,200) is -1200."""
    t = text.strip()
    if t in ("", "-0-"):
        return 0
    m = AMOUNT.match(t)
    if not m:
        return None
    if m["paren"] is not None:
        return -int(m["paren"].replace(",", ""))
    value = int(m["plain"].replace(",", ""))
    return -value if m["minus"] else value


def format_amount(value: int | None) -> str:
    """The inverse of parse_amount, used for messages: -1200 prints as (1,200)."""
    if value is None:
        return "nothing"
    if value == 0:
        return "-0-"
    return f"({-value:,})" if value < 0 else f"{value:,}"


@dataclass(frozen=True)
class Word:
    text: str
    x0: float
    y0: float
    x1: float
    y1: float

    @property
    def yc(self) -> float:
        return (self.y0 + self.y1) / 2


@dataclass(frozen=True)
class Row:
    line: str
    label: str
    amount_text: str  # "" when the amount box is blank
    value: int | None  # None when the amount can't be read as a number
    rect: tuple[float, float, float, float]


@dataclass
class Page:
    doc: str
    number: int  # 1-based, as a person would cite it
    words: list[Word]
    path: Path | None = None
    width: float = 612.0
    height: float = 792.0

    @cached_property
    def header(self) -> str:
        head = [w for w in self.words if w.y1 <= HEADER_BOTTOM]
        head.sort(key=lambda w: (round(w.y0), w.x0))
        return " ".join(w.text for w in head)

    @cached_property
    def form(self) -> str | None:
        for key, title in FORM_TITLES:
            if title.search(self.header):
                return key
        return None

    @property
    def form_name(self) -> str:
        return FORM_NAMES.get(self.form or "", "an unrecognised form")

    @cached_property
    def year(self) -> int | None:
        m = re.search(r"Tax Year (\d{4})", self.header)
        if m is None:  # no "Tax Year" label: take a bare year, but never the year in the preparation date
            m = re.search(r"\b(20\d\d)\b", PREPARED.sub("", self.header))
        return int(m.group(1)) if m else None

    @cached_property
    def amended(self) -> bool:
        return self.form == "form_1040x" or AMENDED.search(self.header) is not None

    @cached_property
    def prepared(self) -> str:
        m = PREPARED.search(self.header)
        return m.group(1) if m else ""

    @property
    def version(self) -> tuple[bool, str]:
        """Sort key: an amended page beats the original, and a later preparation date beats an earlier one."""
        return (self.amended, self.prepared)

    @property
    def version_label(self) -> str:
        kind = "amended" if self.amended else "original"
        return f"{kind}, prepared {self.prepared}" if self.prepared else kind

    @cached_property
    def rows(self) -> dict[str, Row]:
        body = [w for w in self.words if w.y0 >= HEADER_BOTTOM and w.y1 < self.height - FOOTER_MARGIN]
        rows: dict[str, Row] = {}
        for w in body:
            if w.x1 > LINE_X_MAX or not LINE_ID.match(w.text):
                continue
            same = sorted((v for v in body if v is not w and abs(v.yc - w.yc) < ROW_TOLERANCE), key=lambda v: v.x0)
            label = " ".join(v.text for v in same if v.x0 < AMOUNT_X_MIN)
            amount = " ".join(v.text for v in same if v.x0 >= AMOUNT_X_MIN)
            members = [w, *same]
            rect = (
                min(v.x0 for v in members),
                min(v.y0 for v in members),
                max(v.x1 for v in members),
                max(v.y1 for v in members),
            )
            rows.setdefault(w.text, Row(w.text, label, amount, parse_amount(amount), rect))
        return rows

    def value(self, line: str) -> int | None:
        row = self.rows.get(line)
        return row.value if row else None

    def cite(self) -> str:
        return f"{self.doc} p.{self.number}"


def load_pdf(path: Path, max_bytes: int = MAX_BYTES, max_pages: int = MAX_PAGES) -> list[Page]:
    """Every page of one PDF. An unreadable file raises ValueError rather than being skipped: a skipped
    amended return would let the original it replaces pass as the current version."""
    size = path.stat().st_size
    if size > max_bytes:
        raise ValueError(f"{path.name} is {size:,} bytes; the limit is {max_bytes:,}")
    try:
        pdf = pymupdf.open(path, filetype="pdf")
    except pymupdf.FileDataError as err:
        raise ValueError(f"{path.name} isn't a readable PDF") from err
    pages = []
    with pdf:
        if pdf.needs_pass:
            raise ValueError(f"{path.name} is password-protected")
        if pdf.page_count > max_pages:
            raise ValueError(f"{path.name} has {pdf.page_count} pages; the limit is {max_pages}")
        for i, page in enumerate(pdf):
            words = [Word(t, x0, y0, x1, y1) for (x0, y0, x1, y1, t, *_rest) in page.get_text("words")]
            pages.append(Page(path.name, i + 1, words, path, page.rect.width, page.rect.height))
    return pages


def load_folder(folder: Path) -> list[Page]:
    """Every page of every PDF in a client folder (.pdf in any case)."""
    pages: list[Page] = []
    for path in sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() == ".pdf"):
        pages.extend(load_pdf(path))
    return pages


class AmbiguousVersion(LookupError):
    """Two documents each claim to be the newest version of the same form and year."""


def newest(pages: list[Page], form: str, year: int) -> Page | None:
    """The current version of a form for a year: amended beats original, later beats earlier.

    If pages from two different documents tie for newest, there is no way to tell which one is
    current, so this raises AmbiguousVersion instead of picking one by file name. (Pages of the same
    document that share a form are one version, such as a form's continuation page.)"""
    matches = [p for p in pages if p.form == form and p.year == year]
    if not matches:
        return None
    top = max(p.version for p in matches)
    latest = [p for p in matches if p.version == top]
    docs = sorted({p.doc for p in latest})
    if len(docs) > 1:
        raise AmbiguousVersion(
            f"{' and '.join(docs)} both claim to be the current {FORM_NAMES.get(form, form)} for {year} "
            f"({latest[0].version_label})"
        )
    return latest[0]


def superseded_by(page: Page, pages: list[Page]) -> Page | None:
    """The page that replaces this one, if the folder holds a newer version of the same form and year."""
    latest = newest(pages, page.form or "", page.year or 0) if page.form and page.year else None
    if latest is None or latest is page or latest.version <= page.version:
        return None
    return latest
