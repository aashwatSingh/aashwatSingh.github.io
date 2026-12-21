"""Score the comparison against the payor's own change log.

The answer key lists changes the payor says it made, written down from the
"Policy Implementation and History" table. For each one we ask: did the
comparison report that text, with a fitting status? A claim that the tool calls
"same", or attaches to the wrong rule, is a miss.
"""

from __future__ import annotations

import json
from pathlib import Path

from .codes import CodeChange
from .compare import ADDED, CHANGED, MOVED, REMOVED, REWORDED, Change
from .facts import plain
from .parse import Policy

FITS = {
    "added": {ADDED},
    "removed": {REMOVED},
    "amended": {CHANGED, REWORDED},
    "relocated": {MOVED, REWORDED, CHANGED},
}


def load_key(path: str | Path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def judge(claim: dict, changes: list[Change]) -> tuple[bool, str]:
    kind = claim["kind"]
    old, new = plain(claim.get("old", "")), plain(claim.get("new", ""))
    near = []
    for change in changes:
        in_old = bool(old) and change.old is not None and old in plain(change.old.text)
        in_new = bool(new) and change.new is not None and new in plain(change.new.text)
        if not (in_old or in_new):
            continue
        near.append(change.status)
        if change.status not in FITS[kind]:
            # A sentence dropped from inside a longer one is reported as an edit.
            if not (claim.get("inside") and change.status in (CHANGED, REWORDED)):
                continue
        if kind in ("amended", "relocated") and old and new and not (in_old and in_new):
            continue
        if kind == "relocated" and not change.moved:
            continue
        return True, change.status
    return False, ", ".join(sorted(set(near))) or "text not found"


def judge_code(claim: dict, codes: list[CodeChange]) -> tuple[bool, str]:
    for change in codes:
        if (change.code == claim.get("code", "") and claim["column"] in change.column
                and claim.get("old", "") in change.old and claim.get("new", "") in change.new):
            return True, change.kind
    return False, "not in the code tables"


def score(key: dict, changes: list[Change], codes: list[CodeChange]) -> list[dict]:
    rows = []
    for claim in key["claims"]:
        hit, seen = judge_code(claim, codes) if claim["kind"] == "code" else judge(claim, changes)
        rows.append({**claim, "hit": hit, "seen": seen})
    return rows


def unlogged(changes: list[Change], new: Policy, since: str) -> list[Change]:
    """Changed numbers, codes and duties in sections the payor's log never names."""
    named = {s for row in new.log if row.date > since for s in row.sections}
    out = []
    for change in changes:
        if change.status != CHANGED:
            continue
        places = {r.section for r in (change.old, change.new) if r is not None}
        if not places & named:
            out.append(change)
    return out
