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

# Most specific first: "Schedule D (Form 1040)" also contains "Form 1040".
FORMS: list[tuple[str, str]] = [
    ("carryover_worksheet", "Capital Loss Carryover Worksheet"),
    ("schedule_d", "Schedule D (Form 1040)"),
    ("form_1040x", "Form 1040-X"),
    ("form_1099b", "Form 1099-B"),
    ("form_1040", "Form 1040"),
]
FORM_NAMES = dict(FORMS)

LINE_ID = re.compile(r"^\d{1,2}[a-z]?$")
AMOUNT = re.compile(r"^(\()?-?([\d,]+)(\))?$")


def parse_amount(text: str) -> int | None:
    """Parse an amount as printed on a return. A blank box and -0- are zero; (1,200) is -1200."""
    t = text.strip()
    if t in ("", "-0-"):
        return 0
    m = AMOUNT.match(t)
    if not m or bool(m.group(1)) != bool(m.group(3)):
        return None
    value = int(m.group(2).replace(",", ""))
    negative = bool(m.group(1)) or t.startswith("-")
    return -value if negative else value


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
        for key, title in FORMS:
            if title in self.header:
                return key
        return None

    @property
    def form_name(self) -> str:
        return FORM_NAMES.get(self.form or "", "an unrecognised form")

    @cached_property
    def year(self) -> int | None:
        m = re.search(r"Tax Year (\d{4})", self.header) or re.search(r"\b(20\d\d)\b", self.header)
        return int(m.group(1)) if m else None

    @cached_property
    def amended(self) -> bool:
        return "AMENDED" in self.header or self.form == "form_1040x"

    @cached_property
    def prepared(self) -> str:
        m = re.search(r"Prepared (\d{4}-\d{2}-\d{2})", self.header)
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
        body = [w for w in self.words if w.y0 >= HEADER_BOTTOM]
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


def load_pdf(path: Path) -> list[Page]:
    pages = []
    with pymupdf.open(path) as pdf:
        for i, page in enumerate(pdf):
            words = [Word(t, x0, y0, x1, y1) for (x0, y0, x1, y1, t, *_rest) in page.get_text("words")]
            pages.append(Page(path.name, i + 1, words, path, page.rect.width, page.rect.height))
    return pages


def load_folder(folder: Path) -> list[Page]:
    """Every page of every PDF in a client folder."""
    pages: list[Page] = []
    for path in sorted(folder.glob("*.pdf")):
        pages.extend(load_pdf(path))
    return pages


def newest(pages: list[Page], form: str, year: int) -> Page | None:
    """The current version of a form for a year: amended beats original, later beats earlier."""
    matches = [p for p in pages if p.form == form and p.year == year]
    return max(matches, key=lambda p: p.version) if matches else None


def superseded_by(page: Page, pages: list[Page]) -> Page | None:
    """The page that replaces this one, if the folder holds a newer version of the same form and year."""
    latest = newest(pages, page.form or "", page.year or 0) if page.form and page.year else None
    if latest is None or latest is page or latest.version <= page.version:
        return None
    return latest
