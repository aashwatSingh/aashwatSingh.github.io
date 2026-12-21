import random

from amended.compare import compare

PLAN = "The treatment plan must be signed by the therapist before services start."
CAP = "A beneficiary can receive a maximum of 27 therapy visits per calendar year."
NOTE = "Each session note must record the date, the length and the outcome of the visit."


def one(old, new, policy):
    changes = compare(policy(*old), policy(*new))
    return {c.status: c for c in changes}, changes


def test_same_and_moved(policy):
    found, _ = one([("5.1", PLAN), ("7.2", NOTE)], [("5.1", PLAN), ("3.1", NOTE)], policy)
    assert set(found) == {"same", "moved"}
    assert found["moved"].new.section == "3.1"


def test_list_punctuation_and_spacing_do_not_count(policy):
    found, _ = one([("5.1", "the child care plan; and")], [("5.1", "The childcare plan.")], policy)
    assert set(found) == {"same"}


def test_number_change(policy):
    found, _ = one([("5.4", CAP), ("7.2", NOTE)], [("5.3", CAP.replace("27", "30")), ("7.2", NOTE)],
                   policy)
    assert found["changed"].differences == ["27 visits → 30 visits"]
    assert found["changed"].moved


def test_reworded(policy):
    found, _ = one([("5.1", PLAN)],
                   [("5.1", "The treatment plan must be signed by the clinician before services "
                            "start.")], policy)
    assert found["reworded"].differences == []


def test_added_and_removed_with_a_lead(policy):
    found, _ = one([("5.1", PLAN), ("7.2", NOTE)],
                   [("5.1", PLAN), ("7.2", "Claims are paid at the rate on the fee schedule."),
                    ("7.3", "Keep a session note for the visit.")], policy)
    assert found["removed"].old.text == NOTE
    assert found["removed"].nearest.section == "7.3"
    assert "added" in found


def test_repeated_sentence_pairs_with_its_own_section(policy):
    line = "Prior approval is required before services start."
    titles = {"2.0": "Physical therapy", "3.0": "Speech therapy"}
    _, changes = one([("2.0", line), ("3.0", line)], [("2.0", line), ("3.0", line)],
                     lambda *r: policy(*r, titles=titles))
    assert all(c.old.section == c.new.section for c in changes)


def test_rule_folded_into_a_longer_one(policy):
    short = "Service orders are valid for one year."
    found, _ = one([("3.2", short), ("5.1", PLAN)],
                   [("3.6", "Service orders are valid for one year, which is separate from the "
                            "authorization period and does not extend it in any way."),
                    ("5.1", PLAN)], policy)
    assert found["reworded"].part and found["reworded"].old.text == short


def test_house_style_edits_are_flagged(policy):
    rows = [f"Medicaid and NCHC shall cover {thing} when it is medically necessary." for thing in
            ("speech therapy", "physical therapy", "a hearing test", "a wheelchair", "a home visit")]
    old = [("5.1", r) for r in rows]
    new = [("5.1", r.replace(" and NCHC", "")) for r in rows]
    changes = compare(policy(*old), policy(*new))
    assert all(c.status == "reworded" and c.template for c in changes)


def test_every_rule_is_accounted_for_once(policy):
    rng = random.Random(7)
    words = "plan order visit note therapist patient claim code review approval sign date".split()
    for _ in range(25):
        rows = [(f"{rng.randint(1, 7)}.{rng.randint(1, 4)}",
                 "The " + " ".join(rng.choices(words, k=rng.randint(3, 14))) + ".")
                for _ in range(24)]
        old = policy(*rows[:16])
        new = policy(*rows[8:])
        changes = compare(old, new)
        whole = [c for c in changes if not c.part]
        olds = [c.old.key for c in whole if c.old]
        news = [c.new.key for c in whole if c.new]
        assert len(olds) == len(set(olds)) and len(news) == len(set(news))
        assert {c.old.key for c in changes if c.old} == {r.key for r in old.rules}
        assert {c.new.key for c in changes if c.new} == {r.key for r in new.rules}


def test_a_document_against_itself(policy):
    made = policy(("5.1", PLAN), ("5.4", CAP), ("7.2", NOTE))
    assert {c.status for c in compare(made, made)} == {"same"}
