"""Write the data behind index.html: one trimmed report per policy, in report/.

    python build_site.py            # rewrite report/8f.json and report/10a.json
    python build_site.py --check    # fail if either is out of date

The page shows only what these files hold, so nothing on it is typed in by hand.
"""

from __future__ import annotations

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from amended.report import run

HERE = Path(__file__).parent
POLICIES = {
    "8f": ("nc-8f-2020-12-01.pdf", "nc-8f-2026-08-01.pdf", "aba-2020.json", "8f.json"),
    "10a": ("nc-10a-2020-01-12.pdf", "nc-10a-2026-10-01.pdf", "therapy-adult-2020.json", "10a.json"),
}


def _side(rule: dict | None) -> dict | None:
    return rule and {k: rule[k] for k in ("cite", "page", "text", "lead") if k in rule}


def _change(change: dict) -> dict:
    out = {"status": change["status"], "old": _side(change["old"]), "new": _side(change["new"])}
    if change["differences"]:
        out["differences"] = change["differences"]
    if change.get("nearest"):
        out["nearest"] = _side(change["nearest"])
    if change.get("part"):
        out["part"] = True
    return out


def page(report: dict) -> dict:
    checklist, score = report["checklist"], report["score"]
    return {
        **{k: report[k] for k in ("policy", "old", "new", "counts", "codes", "mistakes")},
        "changes": [_change(c) for c in report["changes"]],
        "checklist": {**checklist, "items": [
            {**item, "changes": [_change(c) for c in item["changes"]]} for item in checklist["items"]]},
        "score": {"role": score["role"], "found": sum(c["hit"] for c in score["claims"]),
                  "claims": [{k: c[k] for k in ("id", "where", "says", "hit")} for c in score["claims"]]},
    }


def render(name: str) -> str:
    old, new, checklist, key = POLICIES[name]
    report = run(HERE / "data" / old, HERE / "data" / new,
                 HERE / "checklists" / checklist, HERE / "keys" / key)
    return json.dumps(page(report), ensure_ascii=False, separators=(",", ":")) + "\n"


def main(argv: list[str]) -> int:
    stale = []
    with ProcessPoolExecutor() as pool:
        texts = dict(zip(POLICIES, pool.map(render, POLICIES)))
    for name, text in texts.items():
        path = HERE / "report" / f"{name}.json"
        if "--check" not in argv:
            path.parent.mkdir(exist_ok=True)
            path.write_text(text, encoding="utf-8")
            print(f"{path.name}: {len(text.encode()) // 1024} KB")
        elif not path.exists() or path.read_text(encoding="utf-8") != text:
            stale.append(path.name)
    if stale:
        print("Out of date, run build_site.py:", ", ".join(stale))
    return bool(stale)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
