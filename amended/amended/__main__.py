"""python -m amended OLD.pdf NEW.pdf [--checklist FILE] [--key FILE] [--json FILE] [--full]"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .report import run, text


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="amended", description="Compare two editions of a payor policy, rule by rule.")
    parser.add_argument("old", type=Path, help="the edition your checklist was built from")
    parser.add_argument("new", type=Path, help="the edition in force now")
    parser.add_argument("--checklist", type=Path, help="JSON checklist to re-check")
    parser.add_argument("--key", type=Path, help="answer key to score against")
    parser.add_argument("--json", type=Path, help="write the full report here")
    parser.add_argument("--full", action="store_true", help="also list every changed duty")
    args = parser.parse_args(argv)
    for path in (args.old, args.new, args.checklist, args.key):
        if path and not path.is_file():
            parser.error(f"no such file: {path}")
    report = run(args.old, args.new, args.checklist, args.key)
    if args.json:
        args.json.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(text(report, args.full))
    return 0


if __name__ == "__main__":
    sys.exit(main())
