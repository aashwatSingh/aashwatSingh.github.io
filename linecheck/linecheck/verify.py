"""Check a model's answer against the documents it cites before anyone relies on it.

The model has to say where each number came from: document, page and line. LineCheck then opens
that page and checks, using only what is printed there, that it is the right form, the right tax
year and the current version, that the line is one the question needs, that the line says what the
model says it says, and that the answer follows from the cited numbers. Last, an invariant re-derives
the answer from the source lines with plain arithmetic. Any failed check rejects the attempt.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass, field
from typing import Callable

from .carryover import capital_loss_carryover
from .pages import FORM_NAMES, AmbiguousVersion, Page, format_amount, newest, superseded_by


@dataclass(frozen=True)
class Target:
    """A line the answer must come from, and words its printed label has to contain."""

    form: str
    line: str
    label: str


@dataclass(frozen=True)
class Question:
    id: str
    client: str
    prompt: str
    year: int
    targets: tuple[Target, ...]
    combine: str  # how cited values make the answer: "single" or "negative_sum"
    invariant: str | None = None  # key into INVARIANTS; None skips the last check
    gold: int | None = None  # used for scoring only; the verifier never reads it
    explain: str = ""


@dataclass(frozen=True)
class Citation:
    doc: str
    page: int
    line: str
    value: int


@dataclass(frozen=True)
class Attempt:
    answer: int | None  # None means the model said it could not find the answer
    citations: tuple[Citation, ...] = ()
    mode: str = ""  # what the scripted attempt reproduces; shown in the report, never read by checks


@dataclass(frozen=True)
class Check:
    name: str
    ok: bool
    detail: str
    citation: int | None = None  # index into attempt.citations, for checks about one citation


@dataclass(frozen=True)
class Verdict:
    status: str  # "accept", "reject" or "abstain"
    checks: tuple[Check, ...] = field(default_factory=tuple)

    @property
    def accepted(self) -> bool:
        return self.status == "accept"

    @property
    def failures(self) -> list[Check]:
        return [c for c in self.checks if not c.ok]

    @property
    def reason(self) -> str:
        if self.status == "abstain":
            return "The model said it could not find the answer."
        if self.status == "accept":
            return "Every check passed."
        return self.failures[0].detail


def _words(text: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))


def _label_matches(needle: str, haystack: str) -> bool:
    """Whole words only: "tax" doesn't match "taxable income"."""
    return f" {_words(needle)} " in f" {_words(haystack)} "


def _combine(rule: str, values: list[int]) -> int | None:
    if not values:
        return None
    if rule == "single":
        return values[0] if len(values) == 1 else None
    if rule == "negative_sum":  # an aggregate loss: the carryovers are printed as positive amounts
        return -sum(values)
    raise ValueError(f"unknown combine rule {rule!r}")


# Invariants re-derive the answer from the current version of the source forms. Each returns the
# value and a sentence saying where it came from, or raises LookupError if a source line is missing.


def _need(page: Page | None, line: str, what: str) -> int:
    if page is None:
        raise LookupError(f"no {what} for the year in this folder")
    value = page.value(line)
    if value is None:
        raise LookupError(f"{page.cite()} has no readable line {line}")
    return value


def _invariant_carryover(pages: list[Page], year: int) -> tuple[int, str]:
    d = newest(pages, "schedule_d", year)
    f = newest(pages, "form_1040", year)
    d7, d15 = _need(d, "7", "Schedule D"), _need(d, "15", "Schedule D")
    d16, d21 = _need(d, "16", "Schedule D"), _need(d, "21", "Schedule D")
    if d7 + d15 != d16:
        raise ValueError(f"{d.cite()} doesn't add up: line 7 {format_amount(d7)} plus line 15 {format_amount(d15)} "
                         f"isn't line 16 {format_amount(d16)}")
    if d16 < 0 and d21 not in (max(d16, -3_000), max(d16, -1_500)):  # $1,500 when married filing separately
        raise ValueError(f"{d.cite()} line 21 shows {format_amount(d21)}, which isn't the allowed part of "
                         f"line 16's {format_amount(d16)} loss")
    line1 = _need(f, "11", "Form 1040") - _need(f, "14", "Form 1040")
    ws = capital_loss_carryover(line1, d7, d15, d16, d21)
    value = -ws.total
    return value, (
        f"Re-running the IRS carryover worksheet on {d.cite()} (lines 7, 15, 16, 21) and {f.cite()} "
        f"(lines 11, 14) gives {ws.short_term:,} short-term + {ws.long_term:,} long-term = {format_amount(value)}."
    )


def _invariant_agi(pages: list[Page], year: int) -> tuple[int, str]:
    f = newest(pages, "form_1040", year)
    value = _need(f, "9", "Form 1040") - _need(f, "10", "Form 1040")
    return value, f"Line 9 minus line 10 on {f.cite()} gives {format_amount(value)}."


def _invariant_taxable(pages: list[Page], year: int) -> tuple[int, str]:
    f = newest(pages, "form_1040", year)
    value = max(0, _need(f, "11", "Form 1040") - _need(f, "14", "Form 1040"))
    return value, f"Line 11 minus line 14 on {f.cite()}, floored at zero, gives {format_amount(value)}."


INVARIANTS: dict[str, Callable[[list[Page], int], tuple[int, str]]] = {
    "capital_loss_carryover": _invariant_carryover,
    "agi": _invariant_agi,
    "taxable_income": _invariant_taxable,
}


def verify(question: Question, attempt: Attempt, pages: list[Page]) -> Verdict:
    if question.invariant and question.invariant not in INVARIANTS:
        raise ValueError(f"unknown invariant {question.invariant!r} for {question.id}")
    if attempt.answer is None:
        return Verdict("abstain", (Check("abstained", True, "The model said it could not find the answer."),))

    checks: list[Check] = []
    add = checks.append
    needed = ", ".join(f"{FORM_NAMES[t.form]} line {t.line}" for t in question.targets)

    if attempt.citations:
        add(Check("grounded", True, f"Cites {len(attempt.citations)} line{'s' if len(attempt.citations) != 1 else ''}."))
    else:
        add(Check("grounded", False, "No citation. A number with no source can't be reviewed, even when it happens to be right."))

    by_page = {(p.doc, p.number): p for p in pages}
    covered: Counter[tuple[str, str]] = Counter()  # needed lines cited with the right label

    for i, c in enumerate(attempt.citations):
        page = by_page.get((c.doc, c.page))
        if page is None:
            add(Check("found", False, f"{c.doc} has no page {c.page} in this client's folder.", i))
            continue
        where = page.cite()

        wanted = {t.form for t in question.targets}
        if page.form in wanted:
            add(Check("form", True, f"{where} is {page.form_name}.", i))
        else:
            add(Check("form", False, f"{where} is {page.form_name}; this answer has to come from {needed}.", i))

        if page.year == question.year:
            add(Check("tax_year", True, f"{where} is for tax year {page.year}.", i))
        elif page.year is None:
            add(Check("tax_year", False, f"{where} has no readable tax year; the question asks about {question.year}.", i))
        else:
            add(Check("tax_year", False, f"{where} is from the {page.year} return; the question asks about {question.year}.", i))

        try:
            newer = superseded_by(page, pages)
        except AmbiguousVersion as err:
            add(Check("current_version", False, f"Can't tell which version of {where} is current: {err}.", i))
        else:
            if newer is None:
                add(Check("current_version", True, f"{where} is the current version ({page.version_label}).", i))
            else:
                add(Check("current_version", False, f"{where} ({page.version_label}) was replaced by {newer.cite()} ({newer.version_label}).", i))

        row = page.rows.get(c.line)
        target = next((t for t in question.targets if t.form == page.form and t.line == c.line), None)
        if row is None:
            add(Check("line", False, f"{where} has no line {c.line}.", i))
        elif target is None:
            add(Check("line", False, f"Line {c.line} of {page.form_name} (\u201c{row.label}\u201d) isn't a line this question needs ({needed}).", i))
        elif not _label_matches(target.label, row.label):
            add(Check("line", False, f"Line {c.line} on {where} reads \u201c{row.label}\u201d, not \u201c{target.label}\u201d.", i))
        else:
            add(Check("line", True, f"Line {c.line} reads \u201c{row.label}\u201d.", i))
            covered[(target.form, target.line)] += 1

        if row is None:
            continue
        printed = row.amount_text or "blank"
        if row.value == c.value:
            add(Check("value", True, f"Line {c.line} shows {printed}, as cited.", i))
        else:
            add(Check("value", False, f"Line {c.line} on {where} shows {printed}; the model cited {format_amount(c.value)}.", i))

    if attempt.citations:
        missing = [t for t in question.targets if covered[(t.form, t.line)] == 0]
        repeated = [t for t in question.targets if covered[(t.form, t.line)] > 1]
        if missing:
            names = ", ".join(f"{FORM_NAMES[t.form]} line {t.line}" for t in missing)
            add(Check("complete", False, f"The answer needs {names}, which the citations don't reach."))
        elif repeated:
            names = ", ".join(f"{FORM_NAMES[t.form]} line {t.line}" for t in repeated)
            add(Check("complete", False, f"The citations count {names} more than once; each line the answer needs is cited once."))
        else:
            add(Check("complete", True, "Every line the answer needs is cited exactly once."))

        values = [c.value for c in attempt.citations]
        negative = [v for v in values if v < 0]
        combined = _combine(question.combine, values)
        if question.combine == "negative_sum" and negative:
            shown = [format_amount(v) for v in negative]
            listed = shown[0] if len(shown) == 1 else f"{', '.join(shown[:-1])} and {shown[-1]}"
            add(Check("adds_up", False, f"The answer adds carryovers, which are printed as positive amounts, but the cited "
                                        f"{listed} {'is a loss' if len(shown) == 1 else 'are losses'}."))
        elif combined == attempt.answer:
            add(Check("adds_up", True, f"The cited values give {format_amount(combined)}, the answer given."))
        else:
            add(Check("adds_up", False, f"The cited values give {format_amount(combined)}, but the answer given is {format_amount(attempt.answer)}."))

    if question.invariant:
        try:
            expected, how = INVARIANTS[question.invariant](pages, question.year)
        except (LookupError, ValueError) as err:  # a missing or ambiguous source line, or a form that doesn't add up
            add(Check("recomputed", False, f"Couldn't re-derive the answer: {err}."))
        else:
            if expected == attempt.answer:
                add(Check("recomputed", True, how))
            else:
                add(Check("recomputed", False, f"{how} The answer given is {format_amount(attempt.answer)}."))

    return Verdict("accept" if all(c.ok for c in checks) else "reject", tuple(checks))
