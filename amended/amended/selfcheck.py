"""Look for mistakes inside a payor's own document.

A configuration copied from a policy copies its typos too. Transposed codes and
references to missing sections need nothing but the document itself. Finding a
reference that now lands on the wrong section also uses the older edition.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from .facts import tokens
from .parse import Policy

REFERENCE = re.compile(r"\b(?:sub)?\s?sections?\s+((?:\d{1,2}(?:\.\d{1,2})+(?:\.[a-z])?"
                       r"(?:,? and |,? or |, )?)+)", re.I)


@dataclass
class Problem:
    kind: str  # "code", "reference" or "pointer"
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
            problems.append(Problem("code", row.page, row.cite or "Code table", code, right,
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


COMMON = set("a an and by for from in medicaid nchc of on or related requirements specific "
             "the to with additional covered criteria general limitations services".split())


def _words(text: str) -> set[str]:
    return {w[:-1] if w.endswith("s") else w for w in tokens(text)}


def _subject(title: str) -> set[str]:
    return _words(title) - COMMON


def _share(title: str, words: set[str]) -> float:
    subject = _subject(title)
    return len(subject & words) / len(subject) if subject else 0.0


def _moved_to(was: str, titles: dict[str, str], skip: set[str]) -> str:
    """The one section whose title is about the same thing as an old title.

    At least half of the subject words in the two titles have to be shared. Returns
    "" when nothing reaches that, or when two sections do equally well.
    """
    subject, alike = _subject(was), {}
    for number, title in titles.items():
        other = _subject(title)
        if number not in skip and subject & other:
            alike[number] = len(subject & other) / len(subject | other)
    best = max(alike.values(), default=0)
    found = [number for number, share in alike.items() if share == best]
    return found[0] if best >= 0.5 and len(found) == 1 else ""


def wrong_pointers(old: Policy, new: Policy) -> list[Problem]:
    """A reference to a section that exists but is now about something else.

    Two ways to be sure enough to report it: the sentence matches what that number
    was called in the older edition and not what it is called now, or the words
    right after the reference ("... for more information on discharge") name
    another section.
    """
    problems, seen = [], set()
    for rule in new.rules:
        words = _words(rule.text)
        for match in REFERENCE.finditer(rule.text):
            targets = re.findall(r"\d{1,2}(?:\.\d{1,2})+", match[1])
            after = _words(re.split(r"[.;)]", rule.text[match.end():])[0])
            for target in targets:
                title, was = new.titles.get(target, ""), old.titles.get(target, "")
                if not _subject(title) or (target, rule.section) in seen:
                    continue
                other = next((n for n, t in new.titles.items()
                              if len(_subject(t)) >= 2 and _share(t, after) == 1
                              and n not in targets and n != rule.section), "")
                if not _share(title, words) and _share(was, words) >= 0.5:
                    expected = _moved_to(was, new.titles, {target, rule.section})
                    detail = (f"{target} was \u201c{was}\u201d in the older edition. "
                              f"It is now \u201c{title}\u201d.")
                elif other and not _share(title, after):
                    expected = other
                    detail = (f"{target} is \u201c{title}\u201d. "
                              f"\u201c{new.titles[other]}\u201d is {other}.")
                else:
                    continue
                seen.add((target, rule.section))
                problems.append(Problem("pointer", rule.page, rule.cite, target, expected,
                                        detail, rule.text))
    return problems


def check(policy: Policy, older: Policy | None = None) -> list[Problem]:
    found = wrong_codes(policy) + dead_references(policy)
    return found + (wrong_pointers(older, policy) if older else [])
