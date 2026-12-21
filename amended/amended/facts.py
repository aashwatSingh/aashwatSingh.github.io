"""Pull out the parts of a rule that change what a reviewer has to check.

Two rules can share most of their words and still ask for different things. The
differences that matter are numbers with units, how binding the rule is, whether
it is negated, and billing codes. Those are compared exactly.
"""

from __future__ import annotations

import re
from collections import Counter
from functools import lru_cache

WORDS = {w: n for n, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve".split())}
WORDS |= {"thirty": 30, "ninety": 90}
_NUMBER = r"(?:\d+(?:\.\d+)?|" + "|".join(w for w in WORDS if w != "zero") + r")"
_UNIT = (r"(calendar |business |working )?"
         r"(day|week|month|year|hour|minute|session|percent|children|child|unit|event|visit)s?\b")
# The nearest unit wins: "30 treatment visits per calendar year" is 30 visits.
QUANTITY = re.compile(
    rf"\b({_NUMBER})(?:\s*\(\d+\))?[\s-]*(?:%|(?:[a-z/-]+ ){{0,3}}?{_UNIT})", re.I)
RANGE = re.compile(rf"\b({_NUMBER})\s*-?\s*(?:-|to)\s*({_NUMBER})\b", re.I)
PLAIN = re.compile(r"(?<![\w.§-])(\d+(?:\.\d+)?)(?![\w§]|\.\d)")
REFERENCE = re.compile(
    r"https?://\S+|§+\s*[\w.()-]+|\b(?:sub)?sections?\s+[\d.]+[\w.]*(?:(?:, (?:and )?| and | or )[\d.]+[\w.]*)*"
    r"|\b\d+ ?(?:U\.S\.C\.?|CFR|NCAC|C\.F\.R\.)\s*§*\s*[\w.()]+|\bArticle \w+|\bChapter \w+|\bTitle \d+"
    r"|\b\d{1,2}-[A-Z]\b"  # "Policy 1-H"
    r"|\bpolicy(?: no:?)? \d+[A-Z]?(?:-\d+)?\b|\b\d{1,2}[A-Z](?:-\d+)?\b", re.I)
CODES = re.compile(r"\b\d{5}\b")

DUTY = re.compile(r"\b(must|shall|required?|requires|needs? to|has to|mandatory)\b", re.I)
CHOICE = re.compile(r"\b(may|can|could|permissible|acceptable|optional)\b", re.I)
ADVICE = re.compile(r"\bshould\b", re.I)
NEGATIVE = re.compile(r"\b(not|never|no|none|cannot|without|nor)\b", re.I)
CLAUSE = re.compile(r"[,;:.()]|\b(?:and|or|but)\b|(?=\bnor\b)", re.I)
# "not without", or "not be refused ... without"
CANCELS = re.compile(r"\b(?:not|never)\s+(?:not|never|without)\b"
                     r"|\b(?:not|never|cannot)\s+(?:\w+\s+){0,2}"
                     r"(?:refus|den[iy]|reject|withh|declin|exclud)\w*\b(?:\s+\w+){0,4}\s+without\b", re.I)


@lru_cache(maxsize=None)
def plain(text: str) -> str:
    """Even out typography so that only wording is compared."""
    text = (text.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
            .replace("–", "-").replace("—", "-").replace("\u2011", "-"))
    text = re.sub(r"\s+", " ", text).strip().lower()
    text = re.sub(r"^note:\s*", "", text)
    text = re.sub(r"[;,]?\s*(?:and|or)?\s*[.;:,]*$", "", text)
    return text


@lru_cache(maxsize=None)
def tokens(text: str) -> tuple[str, ...]:
    return tuple(re.findall(r"[a-z0-9]+(?:'[a-z]+)?", plain(text)))


def number(text: str) -> str:
    value = WORDS.get(text.lower(), text)
    return f"{float(value):g}"


def quantities(text: str) -> Counter[str]:
    """Numbers with their units, such as "6 calendar month" or "30 visit"."""
    body = REFERENCE.sub(" ", plain(text))
    body = re.sub(r"\b(to|than|of|least)(?=\d)", r"\1 ", body)  # "up to180 days"
    body = CODES.sub(" ", body)
    found: Counter[str] = Counter()
    spent = []
    for match in RANGE.finditer(body):
        found[f"{number(match[1])} to {number(match[2])}"] += 1
        spent.append(match.span())
    for match in QUANTITY.finditer(body):
        kind = (match[2] or "").strip().lower()
        unit = (match[3] or "percent").lower()
        unit = "child" if unit == "children" else unit
        found[" ".join(p for p in (number(match[1]), kind, unit) if p)] += 1
        spent.append(match.span())
    for match in PLAIN.finditer(body):
        if not any(a <= match.start() < b for a, b in spent):
            found[number(match[1])] += 1
    return found


def _binding(text: str) -> tuple[str, str]:
    """How binding a rule is, and the word that says so."""
    text = re.sub(r"\([^)]*\)", " ", text)
    for name, pattern in (("must", DUTY), ("should", ADVICE), ("may", CHOICE)):
        if match := pattern.search(text):
            return name, match[0].lower()
    return "", ""


def force(text: str) -> str:
    """How binding a rule is: "must", "should", "may" or "" when it only describes."""
    return _binding(text)[0]


def billing_codes(text: str) -> set[str]:
    """Five-digit codes, leaving out statute numbers such as "\u00a7 90731"."""
    return set(CODES.findall(REFERENCE.sub(" ", text)))


def negated(text: str) -> bool:
    """True when any clause of the text says "no".

    The text is split into clauses at punctuation and at "and", "or", "but" and
    "nor". A clause is negated if it has a negative word, however many it has:
    "cannot be billed without a signed order" is one prohibition with a condition.
    Two negatives cancel in two cases only: "not" or "never" directly before "not",
    "never" or "without" ("not without"), and "not", "never" or "cannot" with a verb
    of refusal and then "without" ("shall not refuse without cause"). In the second,
    up to two words may come before the verb and up to four after it. "No" and "none"
    never cancel: "must not exclude any child with no diagnosis" stays negated.

    Known boundary: this is one answer for the whole text. If a rule has two
    prohibitions and loses one, it is still negated and the loss is not seen here.
    "No more than three" also counts as negative.
    """
    return any(NEGATIVE.search(CANCELS.sub(" ", clause)) for clause in CLAUSE.split(text))


def _numbers_only(found: Counter[str]) -> Counter[str]:
    return Counter(n for q in found.elements() for n in re.findall(r"\d+(?:\.\d+)?", q))


def _cancel(gone: list[str], come: list[str]) -> tuple[list[str], list[str]]:
    """"21" and "21 years" are the same number when one side leaves the unit out."""
    come = list(come)
    kept = []
    for item in gone:
        twin = next((c for c in come if c.split()[0] == item.split()[0]
                     and (" " not in c or " " not in item)), None)
        if twin is None:
            kept.append(item)
        else:
            come.remove(twin)
    return kept, come


def _say(items: list[str]) -> str:
    """"6 calendar month" -> "6 calendar months"."""
    out = []
    for item in items:
        count, _, unit = item.partition(" ")
        if unit and count != "1" and not unit.endswith("percent") and " to " not in f" {item} ":
            item = f"{count} children" if unit == "child" else item + "s"
        out.append(item)
    return ", ".join(out)


def _change(gone: list[str], come: list[str], what: str = "") -> str:
    if gone and come:
        return f"{what}{_say(gone)} \u2192 {_say(come)}"
    return f"adds {what}{_say(come)}" if come else f"drops {what}{_say(gone)}"


def differences(old: str, new: str, *, table: bool = False, part: str = "",
                close: bool = True) -> list[str]:
    """Plain-language list of what changed in substance. Empty means wording only.

    part: "old" when the old rule sits inside a longer new one, "new" for the
    reverse. Only the shorter rule's facts are then required to survive.
    close: the two texts are nearly the same, so a lost "not" is meaningful.
    """
    out = []
    before, after = quantities(old), quantities(new)
    if table:
        before, after = _numbers_only(before), _numbers_only(after)
    gone, come = _cancel(sorted((before - after).elements()), sorted((after - before).elements()))
    gone, come = sorted(set(gone)), sorted(set(come))
    if part == "old":
        come = come if gone else []
    if part == "new":
        gone = gone if come else []
    if gone or come:
        out.append(_change(gone, come))
    lost = sorted(billing_codes(old) - billing_codes(new))
    gained = sorted(billing_codes(new) - billing_codes(old))
    if part == "old":
        gained = gained if lost else []
    if part == "new":
        lost = lost if gained else []
    if lost or gained:
        out.append(_change(lost, gained, "code "))
    if not table and not part:
        (a, was), (b, now) = _binding(old), _binding(new)
        if a and b and a != b:
            out.append(f"\u201c{was}\u201d \u2192 \u201c{now}\u201d")
        if close and negated(old) != negated(new):
            out.append("drops \u201cnot\u201d" if negated(old) else "adds \u201cnot\u201d")
    return out
