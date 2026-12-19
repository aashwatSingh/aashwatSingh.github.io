"""Each failure mode TaxBench names is caught by the check meant for it, and right answers pass."""

from dataclasses import replace

import pytest

from linecheck.harness import FIXTURES, load_questions, run
from linecheck.pages import load_folder
from linecheck.verify import Attempt, Citation, Target, verify

# The checks each scripted attempt fails, in order. An empty set means LineCheck let it through.
EXPECTED = {
    "maya-carryover": [set(), {"form", "line", "complete", "recomputed"}, set(), {"tax_year", "recomputed"}, {"grounded"}],
    "daniel-carryover": [{"current_version", "recomputed"}, set(), {"current_version", "recomputed"},
                         {"form", "line", "complete", "recomputed"}, set()],
    "priya-carryover": [{"form", "line", "complete", "adds_up", "recomputed"}, set(), {"value", "recomputed"}, set(),
                        {"form", "line", "complete", "adds_up", "recomputed"}],
    "maya-agi": [set(), set(), {"line", "complete", "recomputed"}, set(), {"tax_year", "recomputed"}],
    "priya-taxable": [{"form", "line", "complete", "recomputed"}, {"grounded"}, {"form", "line", "complete", "recomputed"},
                      {"grounded"}, {"form", "line", "complete", "recomputed"}],
}


@pytest.fixture(scope="module")
def results():
    return {r.question.id: r for r in run()}


@pytest.mark.parametrize("qid", list(EXPECTED))
def test_failing_checks(results, qid):
    r = results[qid]
    got = [{c.name for c in v.failures} for v in r.verdicts]
    assert got == EXPECTED[qid]
    for v, want in zip(r.verdicts, EXPECTED[qid]):
        assert v.accepted == (not want)


def test_nothing_wrong_gets_through(results):
    for r in results.values():
        for a, v in zip(r.attempts, r.verdicts):
            if v.accepted:
                assert a.answer == r.question.gold, (r.question.id, a.mode)


def test_superseded_message_names_both_versions(results):
    v = results["daniel-carryover"].verdicts[0]
    msg = next(c.detail for c in v.failures if c.name == "current_version")
    assert "2023_return.pdf p.3" in msg and "2023_amended_return.pdf p.3" in msg and "2024-09-12" in msg


def test_misread_names_the_printed_value(results):
    v = results["priya-carryover"].verdicts[2]
    msg = next(c.detail for c in v.failures if c.name == "value")
    assert "8,800" in msg and "8,300" in msg


@pytest.fixture(scope="module")
def maya_question():
    q = next(q for q in load_questions(FIXTURES / "questions.json") if q.id == "maya-carryover")
    return q, load_folder(FIXTURES / "clients" / "maya")


RIGHT = (Citation("2023_return.pdf", 3, "8", 9_400), Citation("2023_return.pdf", 3, "13", 6_000))


def test_abstaining_is_not_an_answer(maya_question):
    q, pages = maya_question
    v = verify(q, Attempt(None), pages)
    assert v.status == "abstain" and not v.accepted


def test_cited_page_must_exist(maya_question):
    q, pages = maya_question
    a = Attempt(-15_400, (Citation("2023_return.pdf", 9, "8", 9_400), RIGHT[1]))
    assert "found" in {c.name for c in verify(q, a, pages).failures}


def test_cited_line_must_exist(maya_question):
    q, pages = maya_question
    a = Attempt(-15_400, (RIGHT[0], Citation("2023_return.pdf", 3, "14", 6_000)))
    assert not verify(q, a, pages).accepted


def test_label_must_match(maya_question):
    q, pages = maya_question
    wrong_label = replace(q, targets=(Target("carryover_worksheet", "8", "long-term"), q.targets[1]))
    v = verify(wrong_label, Attempt(-15_400, RIGHT), pages)
    # Line 8 no longer says what the question needs, so it doesn't count toward a complete answer either.
    assert {c.name for c in v.failures} == {"line", "complete"}


def test_answer_must_follow_from_citations(maya_question):
    q, pages = maya_question
    v = verify(q, Attempt(-15_500, RIGHT), pages)
    assert {c.name for c in v.failures} == {"adds_up", "recomputed"}


def test_right_answer_passes_every_check(maya_question):
    q, pages = maya_question
    v = verify(q, Attempt(-15_400, RIGHT), pages)
    assert v.accepted and v.reason == "Every check passed."
    assert {c.name for c in v.checks} >= {"grounded", "form", "tax_year", "current_version", "line", "value",
                                           "complete", "adds_up", "recomputed"}


def test_verifier_never_reads_the_gold_answer(maya_question):
    q, pages = maya_question
    blind = replace(q, gold=None)
    assert verify(blind, Attempt(-15_400, RIGHT), pages).accepted
