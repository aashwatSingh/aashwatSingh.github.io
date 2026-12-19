"""The headline numbers on the report page."""

import json

import pytest

from linecheck.harness import FIXTURES, Result, client_folder, load_questions, run, summarize


def test_summary():
    results = run()
    assert summarize(results) == {
        "questions": 5, "attempts": 25, "k": 5,
        "raw_pass_at_1": 2, "raw_pass_hat_k": 0, "raw_right": 12, "raw_wrong": 13,
        "accepted_right": 9, "accepted_wrong": 0, "rejected_wrong": 13, "rejected_right": 3, "rejected_right_ungrounded": 3,
        "decided_right": 4, "decided_wrong": 0, "routed": 1,
    }
    assert {r.question.id: r.decision for r in results} == {
        "maya-carryover": ("right", -15_400, 1),
        "daniel-carryover": ("right", -33_800, 2),
        "priya-carryover": ("right", -10_000, 2),
        "maya-agi": ("right", 182_000, 1),
        "priya-taxable": ("routed", None, 5),
    }


@pytest.mark.parametrize("client", ["../outside", "../../etc", "maya/../../outside", ".", ""])
def test_client_must_be_a_folder_inside_clients(tmp_path, client):
    (tmp_path / "clients" / "maya").mkdir(parents=True)
    with pytest.raises(ValueError, match="isn't a folder inside"):
        client_folder(tmp_path, client)
    assert client_folder(tmp_path, "maya") == (tmp_path / "clients" / "maya").resolve()


def test_run_refuses_a_client_outside_the_fixtures(tmp_path):
    (tmp_path / "clients").mkdir()
    q = json.loads((FIXTURES / "questions.json").read_text(encoding="utf-8"))[0]
    q["client"] = "../../"
    (tmp_path / "questions.json").write_text(json.dumps([q]), encoding="utf-8")
    (tmp_path / "attempts.json").write_text(json.dumps({q["id"]: []}), encoding="utf-8")
    with pytest.raises(ValueError, match="isn't a folder inside"):
        run(tmp_path)


def test_a_question_with_no_attempts_is_routed_not_a_crash():
    q = load_questions(FIXTURES / "questions.json")[0]
    s = summarize([Result(q, [], [], [])])
    assert s["attempts"] == 0 and s["raw_pass_at_1"] == 0 and s["raw_pass_hat_k"] == 0
    assert s["routed"] == 1 and s["decided_right"] == 0
