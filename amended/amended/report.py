"""Put one comparison together, as plain data and as text for the terminal."""

from __future__ import annotations

from collections import Counter
from pathlib import Path

from . import checklist as lists
from .codes import compare_codes
from .compare import SAME, Change, compare
from .parse import Policy, Rule, parse
from .score import load_key, score
from .selfcheck import check


def _rule(rule: Rule | None) -> dict | None:
    return rule and {"cite": rule.cite, "page": rule.page, "text": rule.text,
                     "title": rule.title, **({"lead": rule.lead} if rule.lead else {})}


def _change(change: Change) -> dict:
    out = {"status": change.status, "score": change.score, "old": _rule(change.old),
           "new": _rule(change.new), "differences": change.differences}
    for flag in ("moved", "part", "template"):
        if getattr(change, flag):
            out[flag] = True
    if change.nearest:
        out["nearest"] = _rule(change.nearest)
    return out


def _cell(item: lists.Item, old: Policy, new: Policy) -> dict:
    """The code-table cell an item checks, as each edition has it. None: no such cell."""
    before, after = lists._cell(item, old), lists._cell(item, new)
    return {"code": item.code, "column": item.column,
            "old": before and before[0], "new": after and after[0]}


def build(old: Policy, new: Policy, checklist: str | Path | None = None,
          key: str | Path | None = None, changes: list[Change] | None = None) -> dict:
    changes = compare(old, new) if changes is None else changes
    codes = compare_codes(old, new)
    report = {
        "policy": new.number,
        "old": {"date": old.amended, "pages": old.pages, "rules": len(old.rules)},
        "new": {"date": new.amended, "pages": new.pages, "rules": len(new.rules)},
        "counts": dict(Counter(c.status for c in changes)),
        "changes": [_change(c) for c in changes if c.status != SAME],
        "codes": [vars(c) for c in codes],
        "mistakes": [vars(p) for p in check(new, old)],
    }
    if checklist:
        data, items = lists.load(checklist)
        results = lists.recheck(items, old, new, changes)
        order = {id(c): i for i, c in enumerate(c for c in changes if c.status != SAME)}
        report["checklist"] = {
            **{k: data.get(k, "") for k in ("name", "built_from", "note")},
            "items": [{
                "id": r.item.id, "check": r.item.check, "verdict": r.verdict, "note": r.note,
                "section": r.item.section, "old_page": r.old_page, "new_page": r.new_page,
                "source": r.item.quote or f"{r.item.code}, {r.item.column}: {r.item.value}",
                **({"cell": _cell(r.item, old, new)} if r.item.code else {}),
                "changes": [_change(c) for c in r.changes],
            } for r in results],
            "uncovered": [order[id(c)] for c in lists.uncovered(results, changes)],
        }
    if key:
        answers = load_key(key)
        report["score"] = {**{k: v for k, v in answers.items() if k != "claims"},
                           "claims": score(answers, changes, codes)}
    return report


def run(old: str | Path, new: str | Path, checklist=None, key=None) -> dict:
    return build(parse(old), parse(new), checklist, key)


LABEL = {"holds": "holds", "moved": "moved", "read": "read again", "edit": "EDIT",
         "gone": "NO MATCH", "unsourced": "NOT SOURCED"}


def text(report: dict, full: bool = False) -> str:
    counts = report["counts"]
    out = [f"Policy {report['policy']}: {report['old']['date']} -> {report['new']['date']}",
           "  " + ", ".join(f"{counts.get(k, 0)} {k}" for k in
                            ("same", "moved", "reworded", "changed", "added", "removed"))]
    if "checklist" in report:
        out += ["", f"Checklist: {report['checklist']['name']}"]
        for item in report["checklist"]["items"]:
            out.append(f"  {LABEL[item['verdict']]:<12}{item['id']:<5}{item['check']}")
            if item["verdict"] != "holds":
                out.append(f"  {'':<17}{item['note']}")
        out.append(f"  {len(report['checklist']['uncovered'])} new or changed duties are not "
                   "covered by any item (--full lists them)")
        if full:
            for index in report["checklist"]["uncovered"]:
                rule = report["changes"][index]["new"]
                out.append(f"    {rule['cite']} (p. {rule['page']}): {rule['text']}")
    if report["codes"]:
        out += ["", "Billing codes"]
        for c in report["codes"]:
            what = {"cell": f"{c['column']}: {c['old']} -> {c['new']}", "added": "now listed",
                    "removed": "no longer listed",
                    "column": f"column {c['old'] or c['new']}: {c['column']}"}[c["kind"]]
            out.append(f"  {c['code'] or '(table)'}  {what}")
    if report["mistakes"]:
        out += ["", "Mistakes in the newer edition itself"]
        for p in report["mistakes"]:
            fix = f" (probably {p['expected']})" if p["expected"] else ""
            out.append(f"  p. {p['page']}, {p['cite']}: {p['found']}{fix}. {p['detail']}")
    if full:
        out += ["", "Changed"]
        for c in report["changes"]:
            if c["status"] == "changed":
                out.append(f"  {c['old']['cite']} -> {c['new']['cite']}: {'; '.join(c['differences'])}")
    if "score" in report:
        claims = report["score"]["claims"]
        out += ["", f"Payor's own change log: found {sum(c['hit'] for c in claims)} of {len(claims)}"]
        out += [f"  missed {c['id']} {c['where']}: {c['says']}" for c in claims if not c["hit"]]
    return "\n".join(out)
