"""The headline numbers on the report page."""

from linecheck.harness import run, summarize


def test_summary():
    results = run()
    assert summarize(results) == {
        "questions": 5, "attempts": 25, "k": 5,
        "raw_pass_at_1": 2, "raw_pass_hat_k": 0, "raw_right": 12, "raw_wrong": 13,
        "accepted_right": 9, "accepted_wrong": 0, "rejected_wrong": 13, "rejected_right": 3,
        "decided_right": 4, "decided_wrong": 0, "routed": 1,
    }
    assert {r.question.id: r.decision for r in results} == {
        "maya-carryover": ("right", -15_400, 1),
        "daniel-carryover": ("right", -33_800, 2),
        "priya-carryover": ("right", -10_000, 2),
        "maya-agi": ("right", 182_000, 1),
        "priya-taxable": ("routed", None, 5),
    }
