"""Re-check a checklist that was built from an older edition.

Each item quotes the rule it came from, or names a cell in the billing-code
table. That source is first looked up in the old edition, so a checklist that was
wrong to begin with is caught before it is compared with anything.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from .compare import ADDED, CHANGED, MOVED, REMOVED, REWORDED, SAME, Change
from .facts import force, plain, tokens
from .parse import Policy, Rule

HOLDS, READ, EDIT, GONE, UNSOURCED = "holds", "read", "edit", "gone", "unsourced"
VERDICT = {SAME: HOLDS, MOVED: MOVED, REWORDED: READ, CHANGED: EDIT, REMOVED: GONE}
WORST = [UNSOURCED, GONE, EDIT, READ, MOVED, HOLDS]


@dataclass
class Item:
    id: str
    check: str
    section: str
    quote: str = ""
    code: str = ""  # or a cell: billing code, column heading, value
    column: str = ""
    value: str = ""


@dataclass
class Result:
    item: Item
    verdict: str
    note: str
    changes: list[Change] = field(default_factory=list)
    old_page: int = 0
    new_page: int = 0


def load(path: str | Path) -> tuple[dict, list[Item]]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return data, [Item(**item) for item in data["items"]]


def find(quote: str, policy: Policy, section: str = "") -> list[Rule]:
    """Rules whose text contains the quote, or that the quote contains."""
    want = plain(quote)
    hits = [r for r in policy.rules if want in plain(r.text)]
    if not hits:
        hits = [r for r in policy.rules if len(tokens(r.text)) >= 4 and plain(r.text) in want]
    here = [r for r in hits if r.section == section]
    return here or hits


def cell(item: Item, policy: Policy) -> tuple[str, int] | None:
    """The value and page of the code-table cell an item names, if the policy has it."""
    for row in policy.codes:
        for name, value in row.cells.items():
            if row.code == item.code and item.column.lower() in name.lower():
                return value, row.page
    return None


def _recheck_cell(item: Item, old: Policy, new: Policy, changes: list[Change]) -> Result:
    before, after = cell(item, old), cell(item, new)
    if before is None or plain(before[0]) != plain(item.value):
        return Result(item, UNSOURCED, "The older edition's code table does not say this.")
    if after is None:
        return Result(item, GONE, f"The newer edition has no {item.column} cell for {item.code}.",
                      old_page=before[1])
    # The cell can stay "Yes" while a new note under the table puts a cap on it.
    notes = [c for c in changes if c.new is not None and c.status in (ADDED, CHANGED)
             and re.search(rf"\b{item.code}\b", c.new.text)]
    if plain(before[0]) != plain(after[0]):
        verdict, note = EDIT, f"{before[0]} \u2192 {after[0]}"
    elif notes:
        many = f"{len(notes)} new rules mention" if len(notes) > 1 else "a new rule mentions"
        verdict, note = READ, f"The table still says {after[0]}, but {many} {item.code}."
    else:
        verdict, note = HOLDS, "Same value in the code table."
    return Result(item, verdict, note, notes, before[1], after[1])


def recheck(items: list[Item], old: Policy, new: Policy, changes: list[Change]) -> list[Result]:
    by_old: dict[int, list[Change]] = {}
    for change in changes:
        if change.old is not None:
            by_old.setdefault(change.old.key, []).append(change)
    results = []
    for item in items:
        if item.code:
            results.append(_recheck_cell(item, old, new, changes))
            continue
        rules = find(item.quote, old, item.section)
        if not rules:
            results.append(Result(item, UNSOURCED, "This quote is not in the older edition."))
            continue
        # Whole rules before fragments of them, and the worst news first.
        linked = sorted((c for r in rules for c in by_old.get(r.key, [])),
                        key=lambda c: (c.part, WORST.index(VERDICT[c.status])))
        whole = [c for c in linked if not c.part] or linked
        first = whole[0]
        verdict = VERDICT[first.status]
        results.append(Result(item, verdict, _note(verdict, whole), linked,
                              first.old.page if first.old else rules[0].page,
                              first.new.page if first.new else 0))
    return results


def _note(verdict: str, changes: list[Change]) -> str:
    if verdict == HOLDS:
        return "Same words, same section."
    if verdict == MOVED:
        return f"Same words, now at {changes[0].new.cite}."
    if verdict == GONE:
        near = changes[0].nearest
        return "No close match in the newer edition." + (
            f" Start at {near.cite}, page {near.page}." if near else "")
    found = [d for c in changes for d in c.differences]
    if verdict == EDIT:
        return "; ".join(dict.fromkeys(found))
    moved = next((f" It is now at {c.new.cite}." for c in changes if c.moved), "")
    kept = min(c.kept for c in changes)
    lost = f" About {round(kept * 10) * 10}% of the old wording is left." if kept < 0.75 else ""
    return "The wording changed, but no number, code or \u201cmust\u201d did." + lost + moved


def uncovered(results: list[Result], changes: list[Change]) -> list[Change]:
    """New or changed duties that no checklist item points at."""
    covered = {c.new.key for r in results for c in r.changes if c.new is not None}
    out = []
    for change in changes:
        if change.new is None or change.new.key in covered or change.status not in (ADDED, CHANGED):
            continue
        if change.part and change.status != CHANGED:
            continue
        if force(change.new.text) or force(change.new.lead):
            out.append(change)
    return out
