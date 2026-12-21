"""Look for mistakes inside one edition of a payor's document.

A configuration copied from a policy copies its typos too. These two checks need
nothing but the document itself.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from .parse import Policy

REFERENCE = re.compile(r"\b(?:sub)?\s?sections?\s+((?:\d{1,2}(?:\.\d{1,2})+(?:\.[a-z])?"
                       r"(?:,? and |,? or |, )?)+)", re.I)


@dataclass
class Problem:
    kind: str  # "code" or "reference"
    page: int
    cite: str
    found: str
    expected: str
    detail: str
    quote: str


def _swaps(code: str) -> set[str]:
    """Every code made by exchanging two digits."""
    out = set()
    for i in range(len(code)):
        for j in range(i + 1, len(code)):
            digits = list(code)
            digits[i], digits[j] = digits[j], digits[i]
            out.add("".join(digits))
    return out - {code}


def wrong_codes(policy: Policy) -> list[Problem]:
    """A code that breaks its table's ascending order, where swapping two digits
    gives the code that belongs in the gap."""
    problems = []
    tables: dict[int, list] = {}
    for row in policy.codes:
        tables.setdefault(row.table, []).append(row)
    for rows in tables.values():
        for before, row, after in zip(rows, rows[1:], rows[2:]):
            low, code, high = before.code, row.code, after.code
            if not low < high or low <= code <= high:
                continue
            fits = sorted(c for c in _swaps(code) if low < c < high)
            if not fits:
                continue
            right = fits[0]
            wrong_at = [r for r in policy.rules if code in r.text]
            right_at = [r for r in policy.rules if right in r.text]
            both = next((r for r in wrong_at if right in r.text), None)
            detail = f"Listed between {low} and {high}, where {right} belongs."
            if right_at:
                pages = sorted({r.page for r in right_at})
                detail += (f" The same document uses {right} on page"
                           f"{'s' if len(pages) > 1 else ''} {', '.join(map(str, pages))}.")
            else:
                detail += f" {right} does not appear anywhere in this edition."
            quote = both.text if both else " | ".join([code, *row.cells.values()])
            problems.append(Problem("code", row.page, "Attachment A, C", code, right,
                                    detail, quote))
    return problems


def dead_references(policy: Policy) -> list[Problem]:
    """A "refer to subsection X" where the document has no X."""
    known = set(policy.titles)
    # A section with children exists even when its own heading was not printed.
    for section in list(known):
        parts = section.split(".")
        known.update(".".join(parts[:n]) for n in range(2, len(parts)))
    paths = {f"{r.section}.{r.path.split('.')[0]}" for r in policy.rules if r.path}
    problems, seen = [], set()
    for rule in policy.rules:
        if re.search(r"NCAC|CFR|State Plan|Clinical Coverage Policy \d+[A-Z]", rule.text) \
                and "ubsection" not in rule.text:
            continue
        for match in REFERENCE.finditer(rule.text):
            for target in re.findall(r"\d{1,2}(?:\.\d{1,2})+(?:\.[a-z])?", match[1]):
                section = re.sub(r"\.[a-z]$", "", target)
                if target in known or target in paths or (section in known and section != target
                                                          and target in paths):
                    continue
                if (target, rule.cite) in seen:
                    continue
                seen.add((target, rule.cite))
                problems.append(Problem(
                    "reference", rule.page, rule.cite, target, "",
                    f"There is no {target} in this edition.", rule.text))
    return problems


def check(policy: Policy) -> list[Problem]:
    return wrong_codes(policy) + dead_references(policy)
