"""Compare the billing-code tables of two editions, cell by cell."""

from __future__ import annotations

from dataclasses import dataclass

from .facts import plain
from .parse import Policy


@dataclass
class CodeChange:
    kind: str  # "added", "removed", "cell" or "column"
    code: str
    column: str = ""
    old: str = ""
    new: str = ""
    old_page: int = 0
    new_page: int = 0


def _grid(policy: Policy) -> tuple[dict[str, dict[str, tuple[str, int]]], dict[str, int], list[str]]:
    cells: dict[str, dict[str, tuple[str, int]]] = {}
    pages: dict[str, int] = {}
    columns: list[str] = []
    for row in policy.codes:
        pages.setdefault(row.code, row.page)
        for name, value in row.cells.items():
            if name.startswith("column "):  # no heading was printed over it
                continue
            if name not in columns:
                columns.append(name)
            cells.setdefault(row.code, {}).setdefault(name, (value, row.page))
    return cells, pages, columns


def compare_codes(old: Policy, new: Policy) -> list[CodeChange]:
    """Empty when either edition has no code table, because then every code would
    look new and that says nothing."""
    if not old.codes or not new.codes:
        return []
    before, old_pages, old_columns = _grid(old)
    after, new_pages, new_columns = _grid(new)
    out = [CodeChange("column", "", name, new="added", new_page=min(new_pages.values()))
           for name in new_columns if name not in old_columns]
    out += [CodeChange("column", "", name, old="removed", old_page=min(old_pages.values()))
            for name in old_columns if name not in new_columns]
    for code in sorted(old_pages.keys() | new_pages.keys()):
        if code not in new_pages:
            out.append(CodeChange("removed", code, old_page=old_pages[code]))
            continue
        if code not in old_pages:
            out.append(CodeChange("added", code, new_page=new_pages[code]))
            continue
        for name in old_columns:
            if name not in before.get(code, {}) or name not in after.get(code, {}):
                continue
            (a, page_a), (b, page_b) = before[code][name], after[code][name]
            if plain(a) != plain(b):
                out.append(CodeChange("cell", code, name, a, b, page_a, page_b))
    return out
