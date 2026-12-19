"""Each failure mode TaxBench names is caught by the check meant for it, and right answers pass."""

from dataclasses import replace

import pytest

import shutil

from linecheck.harness import FIXTURES, load_questions, run
from linecheck.pages import load_folder
from linecheck.verify import Attempt, Citation, Target, _label_matches, verify

# The checks each scripted attempt fails, in order. An empty set means LineCheck let it through.
EXPECTED = {
    # Maya #2 and Daniel #4 cite loss lines from Schedule D, so adds_up rejects their sign as well.
    "maya-carryover": [set(), {"form", "line", "complete", "adds_up", "recomputed"}, set(), {"tax_year", "recomputed"},
                       {"grounded"}],
    "daniel-carryover": [{"current_version", "recomputed"}, set(), {"current_version", "recomputed"},
                         {"form", "line", "complete", "adds_up", "recomputed"}, set()],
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


def _question(qid):
    return next(q for q in load_questions(FIXTURES / "questions.json") if q.id == qid)


DANIEL_RIGHT = (Citation("2023_amended_return.pdf", 3, "8", 0), Citation("2023_amended_return.pdf", 3, "13", 33_800))


def test_a_line_cited_twice_is_rejected():
    q, pages = _question("daniel-carryover"), load_folder(FIXTURES / "clients" / "daniel")
    assert verify(q, Attempt(-33_800, DANIEL_RIGHT), pages).accepted
    twice = Attempt(-33_800, (DANIEL_RIGHT[0], DANIEL_RIGHT[0], DANIEL_RIGHT[1]))
    v = verify(q, twice, pages)
    assert not v.accepted
    msg = next(c.detail for c in v.failures if c.name == "complete")
    assert "Capital Loss Carryover Worksheet line 8 more than once" in msg
    # It still fails when no invariant would catch it.
    assert not verify(replace(q, invariant=None), twice, pages).accepted


def test_invariant_is_optional(maya_question):
    q, pages = maya_question
    v = verify(replace(q, invariant=None), Attempt(-15_400, RIGHT), pages)
    assert v.accepted and "recomputed" not in {c.name for c in v.checks}


def test_unknown_invariant_is_an_error(maya_question):
    q, pages = maya_question
    with pytest.raises(ValueError, match="unknown invariant 'nope'"):
        verify(replace(q, invariant="nope"), Attempt(-15_400, RIGHT), pages)


def test_labels_match_whole_words(maya_question):
    assert not _label_matches("tax", "Taxable income. Subtract line 14 from line 11")
    assert _label_matches("taxable income", "Taxable income. Subtract line 14 from line 11")
    assert _label_matches("short-term capital loss carryover", "Short-term capital loss carryover for 2024")
    q, pages = maya_question
    partial = replace(q, targets=(Target("form_1040", "15", "tax"),), combine="single", invariant=None)
    taxable = next(p for p in pages if p.form == "form_1040" and p.year == 2023).value("15")
    v = verify(partial, Attempt(taxable, (Citation("2023_return.pdf", 1, "15", taxable),)), pages)
    assert "line" in {c.name for c in v.failures}


def test_a_page_with_no_year_gets_a_clean_message(maya_question, fake_page):
    q, pages = maya_question
    no_year = fake_page("Capital Loss Carryover Worksheet", [("8", "Short-term capital loss carryover", 9_400)],
                        doc="undated.pdf")
    v = verify(q, Attempt(-15_400, (Citation("undated.pdf", 1, "8", 9_400), RIGHT[1])), [*pages, no_year])
    msg = next(c.detail for c in v.failures if c.name == "tax_year")
    assert msg == "undated.pdf p.1 has no readable tax year; the question asks about 2023."


def test_tied_versions_fail_current_version_and_recomputed(tmp_path):
    src = FIXTURES / "clients" / "daniel"
    for name in ("2023_return.pdf", "2023_amended_return.pdf"):
        shutil.copy(src / name, tmp_path / name)
    shutil.copy(src / "2023_amended_return.pdf", tmp_path / "2023_amended_return_copy.pdf")
    v = verify(_question("daniel-carryover"), Attempt(-33_800, DANIEL_RIGHT), load_folder(tmp_path))
    failed = {c.name: c.detail for c in v.failures}
    assert {"current_version", "recomputed"} <= set(failed)
    assert "Can't tell which version" in failed["current_version"]
    assert "both claim to be the current" in failed["recomputed"]


def _schedule_d_pages(fake_page, d7, d15, d16, d21):
    d = fake_page("Schedule D (Form 1040) Tax Year 2023 Prepared 2024-04-02",
                  [("7", "Net short-term", d7), ("15", "Net long-term", d15), ("16", "Combine lines 7 and 15", d16),
                   ("21", "Smaller of the loss or (3,000)", d21)], doc="sched_d.pdf")
    f = fake_page("Form 1040 Tax Year 2023 Prepared 2024-04-02",
                  [("11", "Adjusted gross income", 185_000), ("14", "Add lines 12 and 13", 13_850)], doc="f1040.pdf")
    return [d, f]


@pytest.mark.parametrize(
    "lines, problem",
    [((-12_400, -6_000, -18_000, -3_000), "line 7 (12,400) plus line 15 (6,000) isn't line 16 (18,000)"),
     ((-12_400, -6_000, -18_400, -5_000), "line 21 shows (5,000)"),
     ((-12_400, -6_000, -18_400, 0), "line 21 shows -0-")],
)
def test_inconsistent_schedule_d_fails_recomputed(maya_question, fake_page, lines, problem):
    q, _ = maya_question
    v = verify(q, Attempt(-15_400, RIGHT), _schedule_d_pages(fake_page, *lines))
    msg = next(c.detail for c in v.failures if c.name == "recomputed")
    assert msg.startswith("Couldn't re-derive the answer:") and problem in msg


@pytest.mark.parametrize(
    "d21, carryover, shown",
    [(-3_000, -15_400, "(15,400)"),
     (-1_500, -16_900, "(16,900)")],  # the $1,500 limit applies when married filing separately
)
def test_consistent_schedule_d_is_recomputed(maya_question, fake_page, d21, carryover, shown):
    q, _ = maya_question
    v = verify(q, Attempt(carryover, RIGHT), _schedule_d_pages(fake_page, -12_400, -6_000, -18_400, d21))
    recomputed = next(c for c in v.checks if c.name == "recomputed")
    assert recomputed.ok, recomputed.detail
    assert recomputed.detail.endswith(f"= {shown}.")


def test_negative_sum_rejects_loss_lines_with_a_reason(maya_question):
    q, pages = maya_question
    loss = Attempt(-4_100, (Citation("2023_return.pdf", 2, "6", -4_100), Citation("2023_return.pdf", 2, "14", 0)))
    msg = next(c.detail for c in verify(q, loss, pages).failures if c.name == "adds_up")
    assert msg == ("The answer adds carryovers, which are printed as positive amounts, but the cited (4,100) is a loss.")
