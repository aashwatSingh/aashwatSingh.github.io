"""Match every rule in the old edition to its place in the new one."""

from __future__ import annotations

import math
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from functools import lru_cache

from .facts import differences, plain, tokens
from .parse import Policy, Rule

SAME, MOVED, REWORDED, CHANGED = "same", "moved", "reworded", "changed"
ADDED, REMOVED = "added", "removed"

MATCH = 0.56  # below this, two rules are treated as unrelated
SHORT = 5  # a rule with fewer words needs a matching list lead as well
SHORT_MATCH = 0.72
INSIDE = 0.80  # share of a rule's weight found inside a longer rule


# The payor uses these interchangeably, so they count as the same word when
# matching. They are still shown as wording changes.
FOLD = {"authorization": "approval", "authorizations": "approval", "authorized": "approved",
        "needed": "required", "pa": "approval", "contain": "include", "contains": "include"}


@dataclass
class Change:
    status: str
    old: Rule | None
    new: Rule | None
    score: float = 1.0
    moved: bool = False  # the section changed, whatever happened to the wording
    part: bool = False  # one rule is contained in a longer one on the other side
    differences: list[str] = field(default_factory=list)
    kept: float = 1.0  # share of the old rule's wording still present
    template: bool = False  # only house-style edits that repeat across the policy
    nearest: Rule | None = None  # for a removed rule: the closest thing left, to look at


def _bag(text: str) -> Counter[str]:
    words = (FOLD.get(t, t) for t in tokens(text))
    return Counter(w[:-1] if len(w) > 4 and w.endswith("s") else w for w in words)


def _key(rule: Rule) -> str:
    """"child care" and "childcare" are the same words."""
    return "".join(tokens(rule.text))


def _home(rule: Rule) -> str:
    return " ".join(tokens(rule.title))


class _Weights:
    def __init__(self, rules: list[Rule]):
        self.bags = {id(r): _bag(r.text) for r in rules}
        seen: Counter[str] = Counter()
        for bag in self.bags.values():
            seen.update(bag.keys())
        total = len(rules)
        self.idf = {t: math.log(1 + total / n) for t, n in seen.items()}

    def weight(self, bag: Counter[str]) -> float:
        return sum(self.idf[t] * n for t, n in bag.items())

    def overlap(self, a: Rule, b: Rule) -> float:
        return self.weight(self.bags[id(a)] & self.bags[id(b)])

    def dice(self, a: Rule, b: Rule) -> float:
        total = self.weight(self.bags[id(a)]) + self.weight(self.bags[id(b)])
        return 2 * self.overlap(a, b) / total if total else 0.0

    def share(self, text: str, b: Rule) -> float:
        """Share of a piece of text's weight that appears in rule b."""
        bag = _bag(text)
        total = sum(self.idf.get(t, 0) * n for t, n in bag.items())
        both = bag & self.bags[id(b)]
        return sum(self.idf.get(t, 0) * n for t, n in both.items()) / total if total else 0.0

    def inside(self, a: Rule, b: Rule) -> float:
        """Share of a's weight that also appears in b."""
        total = self.weight(self.bags[id(a)])
        return self.overlap(a, b) / total if total else 0.0


@lru_cache(maxsize=None)
def _alike(a: str | tuple[str, ...], b: str | tuple[str, ...]) -> float:
    return SequenceMatcher(None, a, b).ratio()


def _context(a: Rule, b: Rule) -> float:
    """How alike the surroundings are: same section title, same list lead."""
    title = _alike(_home(a), _home(b))
    lead = 0.0
    if a.lead and b.lead:
        lead = _alike(tokens(a.lead), tokens(b.lead))
    elif not a.lead and not b.lead:
        lead = title
    return max(title, lead) * 0.5 + (title + lead) * 0.25


def _moved(a: Rule, b: Rule) -> bool:
    return a.section != b.section


def _status(old: Rule, new: Rule, score: float, part: str = "") -> tuple[str, list[str]]:
    if not part and _key(old) == _key(new):
        return (MOVED if _moved(old, new) else SAME), []
    found = differences(old.text, new.text, table="table" in (old.kind, new.kind),
                        part=part, close=score >= 0.75)
    return (CHANGED if found else REWORDED), found


def _edits(old: Rule, new: Rule) -> list[tuple[str, str]]:
    a, b = tokens(old.text), tokens(new.text)
    return [(" ".join(a[i1:i2]), " ".join(b[j1:j2]))
            for tag, i1, i2, j1, j2 in SequenceMatcher(None, a, b, autojunk=False).get_opcodes()
            if tag != "equal"]


SMALL = {"", "a", "an", "the", "or", "and", "of", "for", "s", "are", "is", "this", "that"}


def _mark_template(changes: list[Change]) -> None:
    """Flag rewordings made only of edits that repeat across the document.

    When "and NCHC" disappears from forty rules, that is one decision by the
    payor, not forty things to read.
    """
    reworded = [c for c in changes if c.status == REWORDED and not c.part]
    edits = {id(c): _edits(c.old, c.new) for c in reworded}
    seen = Counter(e for found in edits.values() for e in set(found))

    def routine(edit: tuple[str, str]) -> bool:
        a, b = edit
        if a in SMALL and b in SMALL:
            return True
        if a.rstrip("s") == b.rstrip("s") or a.replace(" ", "") == b.replace(" ", ""):
            return True
        return seen[edit] >= 4

    for change in reworded:
        change.template = all(routine(e) for e in edits[id(change)])


def compare(old: Policy, new: Policy) -> list[Change]:
    weights = _Weights(old.rules + new.rules)
    left = {r.key: r for r in old.rules}
    right = {r.key: r for r in new.rules}
    pairs: list[tuple[Rule, Rule, float]] = []

    # 1. Identical wording. When a sentence appears more than once, the copy with
    #    the closest surroundings wins.
    by_text: dict[str, list[Rule]] = defaultdict(list)
    for rule in new.rules:
        by_text[_key(rule)].append(rule)
    exact = []
    for rule in old.rules:
        for other in by_text.get(_key(rule), []):
            order = abs(rule.key / len(old.rules) - other.key / len(new.rules))
            exact.append((_context(rule, other) - order * 0.2, rule, other))
    exact.sort(key=lambda item: (-item[0], item[1].key, item[2].key))
    for _, rule, other in exact:
        if rule.key in left and other.key in right:
            pairs.append((rule, other, 1.0))
            del left[rule.key], right[other.key]

    # 2. Close wording, best pair first.
    close = []
    for rule in left.values():
        for other in right.values():
            dice = weights.dice(rule, other)
            if dice < 0.35:
                continue
            order = SequenceMatcher(None, tokens(rule.text), tokens(other.text),
                                    autojunk=False).ratio()
            around = _context(rule, other)
            score = 0.55 * dice + 0.30 * order + 0.15 * around
            few = min(len(tokens(rule.text)), len(tokens(other.text))) < SHORT
            if score >= (SHORT_MATCH if few else MATCH):
                close.append((score, rule, other))
    close.sort(key=lambda item: (-item[0], item[1].key, item[2].key))
    for score, rule, other in close:
        if rule.key in left and other.key in right:
            pairs.append((rule, other, score))
            del left[rule.key], right[other.key]

    changes = []
    for rule, other, score in pairs:
        status, found = _status(rule, other, score)
        changes.append(Change(status, rule, other, round(score, 3), _moved(rule, other),
                              differences=found, kept=round(weights.inside(rule, other), 2)))

    # 3. A rule that was folded into, or split out of, a longer one.
    def best(rule: Rule, pool: list[Rule]) -> tuple[float, Rule | None]:
        words = len(tokens(rule.text))
        if words < 2:
            return 0.0, None
        scored = []
        for other in pool:
            if len(tokens(other.text)) <= words:
                continue
            share = weights.inside(rule, other)
            if words < SHORT:
                # "Nurse Practitioner (NP)" pulled out of a sentence into a list:
                # it must appear there word for word, in a rule about the same thing.
                about = weights.share(rule.lead, other) if rule.lead else 0.0
                if about < 0.35 or plain(rule.text) not in plain(other.text):
                    continue
            scored.append((share + 0.05 * _context(rule, other), other))
        return max(scored, key=lambda item: item[0], default=(0.0, None))

    for side, pool in ((left, new.rules), (right, old.rules)):
        for rule in list(side.values()):
            score, host = best(rule, pool)
            if host is None or score < INSIDE:
                continue
            before, after = (rule, host) if side is left else (host, rule)
            status, found = _status(before, after, score, "old" if side is left else "new")
            changes.append(Change(status, before, after, round(min(score, 1), 3),
                                  _moved(before, after), True, found,
                                  round(weights.inside(before, after), 2)))
            del side[rule.key]

    # A removed rule may only have been rewritten past recognition, so point at the
    # closest rule in the new edition. It is a lead for a person, not a match.
    def nearest(rule: Rule) -> Rule | None:
        ranked = max(new.rules, key=lambda r: weights.dice(rule, r) + 0.1 * _context(rule, r))
        return ranked if weights.dice(rule, ranked) >= 0.25 else None

    changes += [Change(REMOVED, rule, None, 0.0, nearest=nearest(rule))
                for rule in left.values()]
    changes += [Change(ADDED, None, rule, 0.0) for rule in right.values()]
    _mark_template(changes)
    changes.sort(key=lambda c: (c.new.key if c.new else math.inf,
                                c.old.key if c.old else math.inf))
    return changes
