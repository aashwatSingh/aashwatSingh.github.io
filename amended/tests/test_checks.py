import json

import pytest

import build_site
from amended.checklist import Item, load, recheck, uncovered
from amended.codes import compare_codes
from amended.compare import compare
from amended.parse import CodeRow
from amended.report import build
from amended.score import judge, score
from amended.selfcheck import check, wrong_codes, wrong_pointers

ORDER = "A written order is valid for six months from the date of signature."
PLAN = "The treatment plan must be signed by the therapist before services start."
STAMP = "Stamped signatures are not permitted on any record."


def verdict(item, old, new):
    return recheck([item], old, new, compare(old, new))[0]


def test_verdicts(policy):
    old = policy(("5.1", ORDER), ("5.2", PLAN), ("5.3", STAMP),
                 ("5.4", "A picture of the clinic lobby is attached."))
    new = policy(("5.1", ORDER.replace("six months", "90 days")), ("5.2", PLAN), ("7.2", STAMP),
                 ("9.9", "Rates are posted online by the agency."))
    say = lambda section, quote: verdict(Item("1", "", section, quote), old, new).verdict
    assert say("5.1", "valid for six months") == "edit"
    assert say("5.2", PLAN) == "holds"
    assert say("5.3", "Stamped signatures are not permitted") == "moved"
    assert say("5.4", "picture of the clinic lobby") == "gone"
    assert say("5.2", "signed by two therapists") == "unsourced"


def test_worst_verdict_wins_when_a_quote_spans_two_rules(policy):
    old = policy(("5.1", ORDER), ("5.1", PLAN))
    new = policy(("5.1", ORDER.replace("six months", "90 days")), ("5.1", PLAN))
    result = verdict(Item("1", "", "5.1", f"{ORDER} {PLAN}"), old, new)
    assert result.verdict == "edit" and len(result.changes) == 2


@pytest.mark.parametrize("new_rule, verdict, note", [
    (("5.1", STAMP.replace("any record", "any record after 30 days")), "edit", "adds 30 days"),
    (("7.2", STAMP), "moved", "Same words, now at 7.2."),
    (("7.2", "Signatures on any record are kept by the agency for ten years."), "gone",
     "No close match in the newer edition. Start at 7.2, page 9."),
])
def test_the_worst_rule_leads_when_the_first_one_is_unchanged(policy, new_rule, verdict, note):
    old = policy(("5.1", ORDER), ("5.1", STAMP))
    new = policy(("5.1", ORDER), new_rule)
    old.rules[1].page, new.rules[1].page = 8, 9
    result = recheck([Item("1", "", "5.1", f"{ORDER} {STAMP}")], old, new, compare(old, new))[0]
    assert (result.verdict, result.old_page) == (verdict, 8)
    assert note in result.note
    assert [c.old.text for c in result.changes] == [STAMP, ORDER]
    assert result.changes[1].status == "same"


def test_a_repeated_fragment_does_not_unsettle_a_rule_that_holds(policy, tmp_path):
    old = policy(("5.1", PLAN))
    new = policy(("5.1", PLAN), ("7.2", "The treatment plan must be signed by the therapist."))
    path = tmp_path / "list.json"
    path.write_text(json.dumps({"items": [{"id": "1", "check": "", "section": "5.1", "quote": PLAN}]}))
    item, = build(old, new, path)["checklist"]["items"]
    assert (item["verdict"], item["note"]) == ("holds", "Same words, same section.")
    assert [(c["status"], c.get("part")) for c in item["changes"]] == [("same", None), ("reworded", True)]
    assert [c.get("part") for c in map(build_site._change, item["changes"])] == [None, True]


def codes(policy, telehealth, *rules):
    made = policy(*rules)
    for order, (code, value) in enumerate(telehealth):
        made.codes.append(CodeRow(code, {"Unit": "15 minutes", "Telehealth": value}, 1, 1, order))
    return made


def test_code_cell_verdicts(policy):
    old = codes(policy, [("97151", "Yes"), ("97153", "Yes"), ("97155", "Yes")], ("A.C", PLAN))
    new = codes(policy, [("97151", "Yes"), ("97153", "No"), ("97155", "Yes")], ("A.C", PLAN),
                ("A.C", "97155 may use telehealth for at most 50% of billing."))
    say = lambda code, value="Yes": verdict(
        Item("1", "", "A.C", code=code, column="telehealth", value=value), old, new)
    assert say("97151").verdict == "holds"
    assert (say("97153").verdict, say("97153").note) == ("edit", "Yes → No")
    assert say("97151", "No").verdict == "unsourced"
    # The cell is unchanged, but a new note caps it. That must not pass as "holds".
    assert say("97155").verdict == "read"


def test_report_carries_the_cell_from_both_editions(policy, tmp_path):
    old = codes(policy, [("97151", "No"), ("97153", "Yes")], ("A.C", PLAN))
    new = codes(policy, [("97151", "No")], ("A.C", PLAN), ("A.C", "97151 is billed once per year."))
    items = [("97151", "Telehealth", "No"), ("97151", "Unit", "15 minutes"),
             ("97153", "Telehealth", "Yes"), ("97151", "Telehealth", "Yes")]
    path = tmp_path / "list.json"
    path.write_text(json.dumps({"items": [
        {"id": str(i), "check": "", "section": "A.C", "code": code, "column": column, "value": value}
        for i, (code, column, value) in enumerate(items)]}))
    found = build(old, new, path)["checklist"]["items"]
    assert [(i["verdict"], i["cell"]["old"], i["cell"]["new"]) for i in found] == [
        ("read", "No", "No"), ("read", "15 minutes", "15 minutes"),
        ("gone", "Yes", None), ("unsourced", "No", "No")]
    assert found[2]["changes"] == []


def test_uncovered_lists_new_duties_only(policy):
    old = policy(("5.1", PLAN))
    new = policy(("5.1", PLAN), ("5.3", "The plan must include a crisis plan for each patient."),
                 ("1.0", "Autism is a developmental condition."))
    changes = compare(old, new)
    results = recheck([Item("1", "", "5.1", PLAN)], old, new, changes)
    assert [c.new.section for c in uncovered(results, changes)] == ["5.3"]


def test_items_under_a_must_include_lead_are_duties(policy):
    old = policy(("5.1", PLAN))
    new = policy(("5.1", PLAN), ("5.3", "patient age and full diagnosis;", "a",
                                 "The plan must include the following:"))
    changes = compare(old, new)
    assert len(uncovered(recheck([], old, new, changes), changes)) == 1


def test_sample_checklists_load():
    from conftest import ROOT
    for path in sorted((ROOT / "checklists").glob("*.json")):
        data, items = load(path)
        assert "not any company's checklist" in data["note"]
        assert len({i.id for i in items}) == len(items)


def test_compare_codes(policy):
    old = codes(policy, [("97151", "Yes"), ("97152", "Yes")])
    new = codes(policy, [("97151", "No"), ("97153", "Yes")])
    assert [(c.kind, c.code) for c in compare_codes(old, new)] == [
        ("cell", "97151"), ("removed", "97152"), ("added", "97153")]
    assert compare_codes(policy(), new) == []


def test_transposed_code(policy):
    made = codes(policy, [("97153", "Yes"), ("91754", "Yes"), ("97155", "Yes")])
    found, = wrong_codes(made)
    assert (found.found, found.expected) == ("91754", "97154")


def test_wrong_code_is_cited_where_its_table_is(policy):
    made = codes(policy, [("97153", "Yes"), ("91754", "Yes"), ("97155", "Yes")])
    assert wrong_codes(made)[0].cite == "Code table"  # section not known
    for row in made.codes:
        row.section = "B.E"
    assert wrong_codes(made)[0].cite == "Attachment B, E"


def test_codes_out_of_order_without_a_swap_are_left_alone(policy):
    assert wrong_codes(codes(policy, [("97153", ""), ("29075", ""), ("97155", "")])) == []
    assert wrong_codes(codes(policy, [("97151", ""), ("97153", ""), ("97155", "")])) == []


def test_dead_reference(policy):
    made = policy(("5.1", "Refer to subsection 9.4 for details of the plan."),
                  ("5.2", "Refer to subsection 5.1 and 42 CFR 440.110 for details."))
    found, = check(made)
    assert (found.kind, found.found, found.cite) == ("reference", "9.4", "5.1")


def test_reference_that_now_lands_elsewhere(policy):
    before = policy(("3.5", "x y z"), titles={"3.5": "Telephonic Criteria"})
    after = policy(("6.1", "If the rules in subsection 3.5 are met, use telephonic care."),
                   titles={"3.5": "Medical Necessity Criteria", "6.1": "Billing"})
    found, = wrong_pointers(before, after)
    assert "was “Telephonic Criteria”" in found.detail


@pytest.mark.parametrize("titles, expected", [
    ({"3.1": "Telephonic Services"}, "3.1"),  # and not 4.2, which is only in the same sentence
    ({}, ""),  # deleted
    ({"6.1": "Telephonic Billing"}, ""),  # only the section doing the pointing
    ({"3.1": "Telephonic Services", "3.9": "Telephonic Visits"}, ""),  # could be either
])
def test_moved_section_is_found_by_its_title(policy, titles, expected):
    before = policy(("3.5", "x y z"), titles={"3.5": "Telephonic Criteria"})
    after = policy(("6.1", "If the rules in subsections 3.5 and 4.2 are met, use telephonic care."),
                   titles={"3.5": "Medical Necessity Criteria", "4.2": "Record Retention",
                           "6.1": "Billing", **titles})
    found, = wrong_pointers(before, after)
    assert (found.found, found.expected) == ("3.5", expected)


def test_reference_whose_own_words_name_another_section(policy):
    titles = {"3.6": "Service Order", "3.8": "Transition or Discharge Criteria", "6.1": "Plan"}
    after = policy(("6.1", "Reduce hours (refer to subsection 3.6 for more on transition or "
                           "discharge)."), titles=titles)
    found, = wrong_pointers(policy(), after)
    assert found.expected == "3.8"
    fine = policy(("6.1", "Reduce hours (refer to subsection 3.8 for more on transition or "
                          "discharge)."), titles=titles)
    assert wrong_pointers(policy(), fine) == []


def test_score_needs_the_right_status_and_the_right_pair(policy):
    old = policy(("5.1", ORDER), ("5.2", PLAN))
    new = policy(("5.1", ORDER.replace("six months", "90 days")), ("7.2", PLAN))
    changes = compare(old, new)
    claim = lambda **k: judge(k, changes)[0]
    assert claim(kind="amended", old="six months", new="90 days")
    assert claim(kind="relocated", old="signed by the therapist", new="signed by the therapist")
    assert not claim(kind="added", new="90 days")
    assert not claim(kind="removed", old="six months")
    assert not claim(kind="amended", old="six months", new="signed by the therapist")
    assert not claim(kind="removed", old="words that are not there")


def test_score_reads_code_claims(policy):
    found = compare_codes(codes(policy, [("97153", "Yes")]), codes(policy, [("97153", "No")]))
    claim = {"kind": "code", "code": "97153", "column": "Telehealth", "old": "Yes", "new": "No"}
    key = {"claims": [claim, {**claim, "code": "97152"}]}
    assert [r["hit"] for r in score(key, [], found)] == [True, False]


def test_answer_keys_are_well_formed():
    from conftest import ROOT
    for path in (ROOT / "keys").glob("*.json"):
        key = json.loads(path.read_text(encoding="utf-8"))
        assert len({c["id"] for c in key["claims"]}) == len(key["claims"])
        assert all(c["kind"] in ("added", "removed", "amended", "relocated", "code")
                   for c in key["claims"])
        assert all(x["why"] for x in key["left_out"])
