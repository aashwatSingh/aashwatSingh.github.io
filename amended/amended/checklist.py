"""Re-check a checklist that was built from an older edition.

Each item quotes the rule it came from. The quote is first looked up in the old
edition, so a checklist that was wrong to begin with is caught before it is
compared with anything.
"""

from __future__ import annotations

import json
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
    quote: str
    section: str


@dataclass
class Result:
    item: Item
    verdict: str
    note: str
    changes: list[Change] = field(default_factory=list)


def load(path: str | Path) -> tuple[dict, list[Item]]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    items = [Item(i["id"], i["check"], i["quote"], i["section"]) for i in data["items"]]
    return data, items


def find(quote: str, policy: Policy, section: str = "") -> list[Rule]:
    """Rules whose text contains the quote, or that the quote contains."""
    want = plain(quote)
    hits = [r for r in policy.rules if want in plain(r.text)]
    if not hits:
        hits = [r for r in policy.rules if len(tokens(r.text)) >= 4 and plain(r.text) in want]
    here = [r for r in hits if r.section == section]
    return here or hits


def recheck(items: list[Item], old: Policy, changes: list[Change]) -> list[Result]:
    by_old: dict[int, list[Change]] = {}
    for change in changes:
        if change.old is not None:
            by_old.setdefault(change.old.key, []).append(change)
    results = []
    for item in items:
        rules = find(item.quote, old, item.section)
        if not rules:
            results.append(Result(item, UNSOURCED, "This quote is not in the old edition."))
            continue
        linked = [c for r in rules for c in sorted(by_old.get(r.key, []), key=lambda c: c.part)]
        whole = [c for c in linked if not c.part] or linked
        verdicts = [VERDICT[c.status] for c in whole]
        verdict = min(verdicts, key=WORST.index)
        results.append(Result(item, verdict, _note(verdict, whole), linked))
    return results


def _note(verdict: str, changes: list[Change]) -> str:
    if verdict == HOLDS:
        return "Same words, same section."
    if verdict == MOVED:
        return f"Same words, now at {changes[0].new.cite}."
    if verdict == GONE:
        return "No rule in the new edition matches this one."
    found = [d for c in changes for d in c.differences]
    if verdict == EDIT:
        return "; ".join(dict.fromkeys(found))
    return "The wording changed. No number, code or duty did, so a person should read it."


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
