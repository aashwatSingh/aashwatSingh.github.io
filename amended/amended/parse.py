"""Turn a policy PDF into a flat list of rules, each with its section and page.

Everything here reads position and font from the PDF. Nothing is guessed: a line
is a heading because it is bold and numbered, and a list item is nested because it
is indented.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import asdict, dataclass, field
from pathlib import Path

import pymupdf

HEADING = re.compile(r"^(\d{1,2}(?:\.\d{1,2})+)\.?\s+(\S.*)$")
ATTACHMENT = re.compile(r"^Attachment ([A-Z]):\s*(\S.*)$")
LETTER_HEADING = re.compile(r"^([A-Z])\.\s+(\S.*)$")
MARKER = re.compile(r"^([a-z]|[A-Z]|\d{1,2}|[ivx]{2,5})\.\s+(?=\S)")
AMENDED = re.compile(r"(?:Amended|Effective) Date:\s*([A-Z][a-z]+ \d{1,2}, \d{4})")
POLICY = re.compile(r"Clinical Coverage Policy No:\s*([0-9A-Z-]+)")
LISTED_POLICY = re.compile(r"^\d{1,2}-?[A-Z](?:-\d+)?[,:]\s")
CODE = re.compile(r"\b(\d{5})\b")
BOILERPLATE = re.compile(
    r"^(CPT codes, descriptors, and other data only|All rights reserved\. Applicable FARS)"
)
END_OF_THOUGHT = re.compile(r"[.;:!?][\"”’)\]]*$")
ABBREVIATION = re.compile(
    r"(?:\b(?:No|Dr|Mr|Ms|vs|etc|e\.g|i\.e|U\.S|G\.S|N\.C|Sec|Art|Inc|St)|\b[A-Z])\.$"
)
ROMAN = ("i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii")


def format_cite(section: str, path: str = "") -> str:
    """How a place in the policy is written for a reader: "5.3.1.a", "Attachment A, C"."""
    where = {"Front": "Opening page", "Related": "Related policies"}.get(section, "")
    if where:
        return where
    where = section
    if section[:1].isalpha():
        letter, _, rest = section.partition(".")
        where = f"Attachment {letter}" + (f", {rest}" if rest else "")
    return f"{where}.{path}" if path else where


@dataclass
class Rule:
    """One sentence, list item or table row."""

    key: int
    section: str  # "5.3.1", or "A.C" for Attachment A, section C
    title: str
    path: str  # list position inside the section, such as "d" or "a.1"
    text: str
    page: int  # page of the PDF file, counted from 1
    lead: str = ""  # the sentence that introduces the list this item belongs to
    kind: str = "text"  # "text" or "table"

    @property
    def cite(self) -> str:
        return format_cite(self.section, self.path)

    def as_dict(self) -> dict:
        return {**asdict(self), "cite": self.cite}


@dataclass
class CodeRow:
    code: str
    cells: dict[str, str]
    page: int
    table: int
    order: int
    section: str = ""

    @property
    def cite(self) -> str:
        return format_cite(self.section)


@dataclass
class LogRow:
    """One row of the payor's own "Policy Implementation and History" table."""

    date: str  # ISO
    sections: list[str]
    where: str
    change: str
    page: int


@dataclass
class Policy:
    number: str
    amended: str
    pages: int
    rules: list[Rule] = field(default_factory=list)
    titles: dict[str, str] = field(default_factory=dict)
    codes: list[CodeRow] = field(default_factory=list)
    log: list[LogRow] = field(default_factory=list)
    log_pages: tuple[int, int] = (0, 0)


@dataclass
class _Row:
    page: int
    x: float
    y: float
    y1: float
    text: str
    bold: bool
    size: float


def _clean(text: str) -> str:
    text = text.replace("\u00a0", " ").replace("\u00ad", "").replace("\uf0b7", "•")
    return re.sub(r"\s+", " ", text).strip()


def _rows(page: pymupdf.Page, number: int) -> list[_Row]:
    """Group a page's text into visual rows, top to bottom."""
    lines = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            spans = [s for s in line["spans"] if s["text"].strip()]
            if not spans:
                continue
            x0 = spans[0]["bbox"][0]
            lines.append(
                (line["bbox"][1], x0, line["bbox"][3],
                 "".join(s["text"] for s in line["spans"]),
                 bool(spans[0]["flags"] & 16), spans[0]["size"])
            )
    lines.sort(key=lambda item: (item[0], item[1]))
    grouped: list[list[tuple]] = []
    for line in lines:
        middle = (line[0] + line[2]) / 2
        if grouped:
            first = grouped[-1][0]
            if first[0] < middle < first[2] and abs(first[2] - line[2]) < 5:
                grouped[-1].append(line)
                continue
        grouped.append([line])
    rows = []
    for group in grouped:
        group.sort(key=lambda item: item[1])
        text = _clean(" ".join(part[3] for part in group))
        if text:
            rows.append(_Row(number, group[0][1], group[0][0], max(p[2] for p in group),
                             text, group[0][4], group[0][5]))
    return rows


def _furniture(pages: list[list[_Row]]) -> set[str]:
    """Running headers repeat on most pages at the same height. Find them."""
    seen: Counter[str] = Counter()
    for rows in pages:
        seen.update({r.text for r in rows if r.y < 90})
    return {text for text, count in seen.items() if count > len(pages) * 0.5}


def _marker_kind(marker: str) -> str:
    if marker.isdigit():
        return "number"
    if marker.isupper():
        return "upper"
    return "roman" if len(marker) > 1 else "lower"


def _split_sentences(text: str) -> list[tuple[int, str]]:
    """Split on sentence ends, leaving abbreviations and section numbers alone."""
    out, start = [], 0
    for match in re.finditer(
        r"(?:[.!?][\"”’)\]]*|https?://\S+)\s+(?=[\"“(]?[A-Z0-9])", text
    ):
        head = text[start:match.start() + 1]
        if text[match.start()] in ".!?" and ABBREVIATION.search(head):
            continue
        piece = text[start:match.end()].strip()
        if piece:
            out.append((start, piece))
        start = match.end()
    tail = text[start:].strip()
    if tail:
        out.append((start, tail))
    return out


def iso_date(text: str) -> str:
    months = ("January February March April May June July August September "
              "October November December").split()
    match = re.match(r"([A-Z][a-z]+) (\d{1,2}), (\d{4})$", text.strip())
    if match and match[1] in months:
        return f"{match[3]}-{months.index(match[1]) + 1:02d}-{int(match[2]):02d}"
    match = re.match(r"(\d{1,2})/(\d{1,2})/(\d{2,4})$", text.strip())
    if match:
        year = int(match[3]) + (2000 if len(match[3]) == 2 else 0)
        return f"{year}-{int(match[1]):02d}-{int(match[2]):02d}"
    return ""


class _Builder:
    """Consumes rows in reading order and emits rules."""

    def __init__(self) -> None:
        self.rules: list[Rule] = []
        self.titles: dict[str, str] = {}
        self.section = ""
        self.title = ""
        self.attachment = ""
        self.stack: list[tuple[str, str, float]] = []  # (kind, marker, x)
        self.parts: list[tuple[str, int]] = []
        self.lead_by_depth: dict[int, str] = {}
        self.last: _Row | None = None
        self.heading_row: _Row | None = None

    # -- structure -----------------------------------------------------------
    def heading(self, section: str, title: str, row: _Row | None = None) -> None:
        self.flush()
        self.section, self.title = section, title
        self.titles.setdefault(section, title)
        self.stack, self.lead_by_depth, self.last = [], {}, None
        self.heading_row = row

    def wraps_heading(self, row: _Row) -> bool:
        """A long heading runs onto a second bold line. Join it to the first."""
        above = self.heading_row
        if (above is None or self.parts or row.page != above.page
                or row.y - above.y1 > 4 or not -0.6 <= row.size - above.size <= 1.2
                or row.x < above.x or re.match(r"(?:\d|[A-Z]\.\s|Note\b|Attachment )", row.text)):
            return False
        first = self.titles[self.section] == self.title
        self.title = f"{self.title} {row.text.rstrip(' :')}"
        if first:
            self.titles[self.section] = self.title
        self.heading_row = row
        return True

    def _depth(self) -> int:
        return len(self.stack)

    def _path(self) -> str:
        return ".".join(marker for _, marker, _ in self.stack)

    def flush(self) -> None:
        if not self.parts:
            return
        text, offsets = "", []
        for piece, page in self.parts:
            glue = "" if not text or text.endswith(("-", "/")) else " "
            offsets.append((len(text) + len(glue), page))
            text += glue + piece
        self.parts = []
        depth = self._depth()
        lead = self.lead_by_depth.get(depth - 1, "") if depth else ""
        sentences = _split_sentences(text)
        for start, sentence in sentences:
            page = [p for at, p in offsets if at <= start][-1]
            if len(re.findall(r"\w", sentence)) < 2 or self._is_label(sentence, lead):
                continue
            self.rules.append(Rule(len(self.rules), self.section, self.title,
                                   self._path(), sentence, page, lead))
        if sentences:
            self.lead_by_depth[depth] = sentences[-1][1]
            for deeper in [d for d in self.lead_by_depth if d > depth]:
                del self.lead_by_depth[deeper]

    @staticmethod
    def _is_label(text: str, lead: str) -> bool:
        """"Discharge" or "Audiology Treatment": a caption, with nothing to check."""
        return (not lead and len(text.split()) <= 5 and not re.search(r"\d", text)
                and not END_OF_THOUGHT.search(text) and text.lower() != "none apply")

    # -- rows ----------------------------------------------------------------
    def row(self, row: _Row) -> None:
        if self.section == "Related" and LISTED_POLICY.match(row.text):
            self.flush()
        match = MARKER.match(row.text)
        if match and self._is_item(match[1], row):
            self.flush()
            self._enter(match[1], row.x)
            self.parts.append((row.text[match.end():], row.page))
            self.last = row
            return
        if self.parts and not self._continues(row):
            self.flush()
            while self.stack and row.x <= self.stack[-1][2] + 6:
                self.stack.pop()
        self.parts.append((row.text, row.page))
        self.last = row

    def _is_item(self, marker: str, row: _Row) -> bool:
        """An "a." that starts a row is a list item unless it wraps a sentence."""
        if self.parts and self.last is not None:
            ends = END_OF_THOUGHT.search(self.parts[-1][0]) or re.search(
                r"\b(and|or)$", self.parts[-1][0])
            if not ends and row.page == self.last.page and row.y - self.last.y1 < 1.5:
                previous = self._previous_marker(marker, row.x)
                return previous
        return True

    def _previous_marker(self, marker: str, x: float) -> bool:
        """True when this marker is the next one in a list already open."""
        for kind, last, at in reversed(self.stack):
            if abs(at - x) < 8 and self._follows(kind, last, marker):
                return True
        return marker in ("a", "A", "1", "i")

    @staticmethod
    def _follows(kind: str, last: str, marker: str) -> bool:
        if kind == "number":
            return marker.isdigit() and int(marker) == int(last) + 1
        if kind == "roman":
            return (last in ROMAN and marker in ROMAN
                    and ROMAN.index(marker) == ROMAN.index(last) + 1)
        return len(marker) == 1 and len(last) == 1 and ord(marker) == ord(last) + 1

    def _enter(self, marker: str, x: float) -> None:
        kind = _marker_kind(marker)
        # Prefer continuing a list that is already open.
        for index in range(len(self.stack) - 1, -1, -1):
            open_kind, last, at = self.stack[index]
            if self._follows(open_kind, last, marker) and abs(at - x) < 14:
                self.stack = self.stack[:index] + [(open_kind, marker, min(at, x))]
                return
        if marker == "i":
            kind = "roman"
        while self.stack and self.stack[-1][2] > x + 6:
            self.stack.pop()
        if self.stack and abs(self.stack[-1][2] - x) <= 6 and self.stack[-1][0] == kind:
            self.stack.pop()
        self.stack.append((kind, marker, x))

    def _continues(self, row: _Row) -> bool:
        last = self.last
        if last is None:
            return True
        text = self.parts[-1][0]
        finished = bool(END_OF_THOUGHT.search(text))
        if row.page != last.page:
            return not finished
        gap = row.y - last.y1
        if self.stack and row.x <= self.stack[-1][2] + 6:
            # Back out at the margin: a new paragraph unless mid-sentence.
            return not finished and row.text[:1].islower()
        if gap > 5.5:
            return not finished and row.text[:1].islower()
        return True


def _has_grid(page: pymupdf.Page, clip: pymupdf.Rect) -> bool:
    """Table detection is slow, so only run it on pages that have ruled lines."""
    # Compare heights directly: a hairline has no area, so it never "intersects".
    return sum(1 for d in page.get_drawings()
               if d["rect"].y1 >= clip.y0 and d["rect"].y0 <= clip.y1) > 3


def _in_any(row: _Row, boxes: list[pymupdf.Rect]) -> bool:
    middle = (row.y + row.y1) / 2
    return any(b.y0 - 1 <= middle <= b.y1 + 1 and row.x >= b.x0 - 4 and row.x <= b.x1
               for b in boxes)


def _in_sequence(number: str, seen: dict[str, str]) -> bool:
    """Reject a bold cross-reference that happens to start a line.

    A real heading comes after every heading before it, and its parent is open.
    """
    want = tuple(int(n) for n in number.split("."))
    numbered = [tuple(int(n) for n in s.split(".")) for s in seen if s[0].isdigit()]
    if numbered and want <= max(numbered):
        return False
    if want[-1] == 0 and len(want) == 2:
        return True
    parent = want[:-1] if len(want) > 2 else (want[0], 0)
    return ".".join(map(str, parent)) in seen


def _log_sections(where: str) -> list[str]:
    found = re.findall(r"\b\d{1,2}(?:\.\d{1,2})+", where)
    for match in re.finditer(r"Attachment ([A-Z])\b(?:[,:]?\s*(?:Section\s*)?([A-Z])\b)?", where):
        found.append(match[1] + (f".{match[2]}" if match[2] else ""))
    return found


def parse(path: str | Path) -> Policy:
    with pymupdf.open(path) as document:
        return _parse(document)


def _parse(document: pymupdf.Document) -> Policy:
    pages = [_rows(page, index) for index, page in enumerate(document, 1)]
    furniture = _furniture(pages)
    first = "\n".join(row.text for row in pages[0])
    number, amended = POLICY.search(first), AMENDED.search(first)
    policy = Policy(number[1] if number else "", iso_date(amended[1]) if amended else "",
                    len(document))
    build = _Builder()
    state = "contents"
    header: dict[str, list[str]] = {}
    table_id = 0
    log_start = log_end = 0

    for index, rows in enumerate(pages, 1):
        rect = document[index - 1].rect
        bottom = rect.height - 47  # the footer starts here
        header_end = max([r.y1 for r in rows if r.y < 90
                          and (r.text in furniture or "Amended Date:" in r.text)] or [0])
        rows = [r for r in rows
                if r.y > header_end and r.y < bottom and not BOILERPLATE.match(r.text)]
        if state == "contents":
            if any(re.search(r"\.{6,}", r.text) for r in rows):
                continue
            state = "body"
            build.heading("Front", "Before section 1.0")
        clip = pymupdf.Rect(0, header_end + 1, rect.width, bottom)
        tables = []
        if _has_grid(document[index - 1], clip):
            tables = [t for t in document[index - 1].find_tables(clip=clip).tables
                      if t.col_count > 1]
        starts = [r.y for r in rows
                  if r.bold and re.match(r"^8\.0\s+Policy Implementation", r.text)]
        ends = [r.y for r in rows if r.bold and ATTACHMENT.match(r.text)
                and not _in_any(r, [pymupdf.Rect(t.bbox) for t in tables])]
        if starts:
            state, log_start = "log", index
        if state == "log" and ends:
            log_end = index - 1 if ends[0] < 200 else index

        done: set[int] = set()
        boxes = [pymupdf.Rect(t.bbox) for t in tables]
        for row in rows:
            if state == "log":
                if starts and row.y < starts[0]:
                    pass  # still section 7
                elif ends and row.y >= ends[0]:
                    state = "body"
                else:
                    if starts and row.y == starts[0]:
                        build.flush()
                        build.titles["8.0"] = "Policy Implementation and History"
                    for which, box in enumerate(boxes):
                        if which not in done and _in_any(row, [box]):
                            done.add(which)
                            _read_log(tables[which], index, policy)
                    continue
            hit = [i for i, b in enumerate(boxes) if _in_any(row, [b])]
            if hit:
                if hit[0] not in done:
                    done.add(hit[0])
                    build.flush()
                    table_id = _read_table(tables[hit[0]], index, policy, build, header, table_id)
                continue
            if row.bold and row.text.startswith("Related Clinical Coverage Policies"):
                build.heading("Related", "Related Clinical Coverage Policies", row)
                continue
            if row.bold and build.wraps_heading(row):
                continue
            if row.bold:
                match = HEADING.match(row.text)
                if (match and not match[2][:1].islower()
                        and _in_sequence(match[1], build.titles)):
                    build.attachment = ""
                    build.heading(match[1], match[2].rstrip(" :"), row)
                    continue
                match = ATTACHMENT.match(row.text)
                if match:
                    build.attachment = match[1]
                    build.heading(match[1], match[2], row)
                    continue
                match = LETTER_HEADING.match(row.text)
                if match and build.attachment and row.size >= 10.5:
                    build.heading(f"{build.attachment}.{match[1]}", match[2].rstrip(" :"), row)
                    continue
            build.row(row)
    build.flush()
    policy.rules, policy.titles = build.rules, build.titles
    policy.log_pages = (log_start, log_end or log_start)
    return policy


def _read_log(table, page: int, policy: Policy) -> None:
    grid = [[_clean(c or "") for c in row] for row in table.extract()]
    # The finder sometimes reports an empty column between two real ones.
    width = len(grid[0]) if grid else 0
    spare = [i for i in range(1, width) if not any(row[i] for row in grid)][:max(width - 3, 0)]
    for row in grid:
        cells = [c for i, c in enumerate(row) if i not in spare]
        cells += [""] * (3 - len(cells))
        date = iso_date(cells[0])
        if date:
            policy.log.append(LogRow(date, _log_sections(cells[1]), cells[1], cells[2], page))
        elif cells[0].lower() != "date" and policy.log and (cells[1] or cells[2]):
            last = policy.log[-1]
            if cells[1]:  # same date, next section
                policy.log.append(LogRow(last.date, _log_sections(cells[1]), cells[1],
                                         cells[2], page))
            else:
                last.change = _clean(last.change + " " + cells[2])


def _read_table(table, page: int, policy: Policy, build: _Builder,
                header: dict[str, list[str]], table_id: int) -> int:
    grid = [[_clean(c or "") for c in row] for row in table.extract()]
    if not grid:
        return table_id
    names = None
    if not CODE.match(grid[0][0]):
        columns = header.get("codes") or []
        last = policy.codes[-1] if policy.codes else None
        if not grid[0][0] and last and last.page == page - 1 and len(columns) == len(grid[0]):
            # The last row of the previous page runs over. Finish its cells.
            for i, text in enumerate(grid[0]):
                if text and columns[i] in last.cells:
                    last.cells[columns[i]] = _clean(f"{last.cells[columns[i]]} {text}")
            grid = grid[1:]
        else:
            names = grid[0]
    codes_here = any(CODE.match(row[0]) for row in grid)
    if codes_here:
        if names:
            header["codes"] = names
            table_id += 1
        elif not header.get("codes") or len(header["codes"]) != len(grid[0]):
            table_id += 1
        columns = names or header.get("codes") or []
        for row in grid:
            for code in CODE.findall(row[0]):
                cells = {columns[i] if i < len(columns) and columns[i] else f"column {i + 1}": c
                         for i, c in enumerate(row) if i}
                order = sum(1 for r in policy.codes if r.table == table_id)
                policy.codes.append(CodeRow(code, cells, page, table_id, order, build.section))
        return table_id
    lead = build.rules[-1].text if build.rules else ""
    for row in grid:
        text = " | ".join(c for c in row if c)
        if len(re.findall(r"\w", text)) > 2:
            build.rules.append(Rule(len(build.rules), build.section, build.title, "",
                                    text, page, lead, "table"))
    return table_id
