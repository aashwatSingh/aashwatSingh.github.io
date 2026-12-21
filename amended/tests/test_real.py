"""Checks on the four real policies. Every fact here was read off the PDF by eye."""

import pytest
from conftest import ROOT

from amended.facts import plain
from amended.report import build, text
from amended.score import load_key


def rule(changes, phrase, side="old"):
    return [c for c in changes
            if getattr(c, side) is not None and phrase in plain(getattr(c, side).text)]


def test_editions(real):
    assert [(p.number, p.amended, p.pages) for p in real.values()] == [
        ("10A", "2020-01-12", 47), ("10A", "2026-10-01", 56),
        ("8F", "2020-12-01", 25), ("8F", "2026-08-01", 42)]


def test_every_key_phrase_is_in_the_edition_it_names(real):
    names = list(real)
    for key, old, new in (("10a", *names[:2]), ("8f", *names[2:])):
        for claim in load_key(ROOT / "keys" / f"{key}.json")["claims"]:
            for side, name in (("old", old), ("new", new)):
                if side in claim and claim["kind"] != "code":
                    assert any(plain(claim[side]) in plain(r.text) for r in real[name].rules), claim


def test_adult_visit_cap(therapy):
    change, = [c for c in rule(therapy[2], "maximum of 27 therapy") if not c.part]
    assert change.differences == ["27 visits → 30 visits"]


def test_plan_duration(therapy):
    change, = rule(therapy[2], "duration of the therapy treatment plan consisting")
    assert change.differences == ["6 months → 6 calendar months"]


def test_first_request_limit_is_gone(therapy):
    change, = rule(therapy[2], "the first prior approval request within a calendar year")
    assert change.status == "removed"


def test_discharge_window_and_a_new_not(aba):
    window, = rule(aba[2], "over at least six months")
    assert window.differences == ["6 months → 180 calendar days"]
    flipped, = rule(aba[2], "expectation that ongoing treatment interventions")
    assert flipped.differences == ["adds “not”"]


def test_ninety_day_authorizations_are_new(aba):
    change, = rule(aba[2], "medicaid covers up to 90 calendar days", "new")
    assert change.status == "added" and change.new.page == 14


@pytest.fixture(scope="module")
def reports(therapy, aba):
    return {
        "10a": build(*therapy[:2], ROOT / "checklists/therapy-adult-2020.json",
                     ROOT / "keys/10a.json", therapy[2]),
        "8f": build(*aba[:2], ROOT / "checklists/aba-2020.json", ROOT / "keys/8f.json", aba[2]),
    }


def test_score_is_the_one_we_publish(reports):
    hits = {k: (sum(c["hit"] for c in r["score"]["claims"]), len(r["score"]["claims"]))
            for k, r in reports.items()}
    assert hits == {"10a": (57, 58), "8f": (66, 70)}


def test_mistakes_in_the_payors_document(reports):
    assert reports["10a"]["mistakes"] == []
    assert [(m["page"], m["found"], m["expected"]) for m in reports["8f"]["mistakes"]] == [
        (36, "91754", "97154"), (10, "3.5.2", ""), (20, "3.2.6", "3.2.8"), (36, "3.2.5", "3.1.2")]


def test_telehealth_table(reports):
    cells = {(c["code"], c["old"], c["new"]) for c in reports["8f"]["codes"]
             if "Telehealth" in c["column"]}
    assert cells == {("97152", "Yes", "No"), ("97153", "Yes", "No"), ("91754", "Yes", "No")}


@pytest.mark.parametrize("key, verdicts", [
    ("10a", {"edit": 2, "gone": 1, "read": 5, "moved": 1, "holds": 4}),
    ("8f", {"edit": 5, "gone": 3, "read": 4, "moved": 1, "holds": 1}),
])
def test_checklist_verdicts(reports, key, verdicts):
    found = [i["verdict"] for i in reports[key]["checklist"]["items"]]
    assert {v: found.count(v) for v in set(found)} == verdicts


def test_text_report_mentions_what_matters(reports):
    out = text(reports["8f"], full=True)
    for piece in ("NO MATCH", "Yes -> No", "91754 (probably 97154)", "found 66 of 70"):
        assert piece in out
