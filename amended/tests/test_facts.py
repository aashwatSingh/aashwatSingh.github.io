import pytest

from amended.facts import differences, force, negated, plain, quantities, tokens


@pytest.mark.parametrize("text, found", [
    ("no more than six months", ["6 month"]),
    ("no more than six calendar months", ["6 calendar month"]),
    ("up to 180 calendar days", ["180 calendar day"]),
    ("up to180 calendar days", ["180 calendar day"]),
    ("30 treatment visits per calendar year", ["30 visit"]),
    ("ten percent (10%) of all services", ["10 percent"]),
    ("maximum of 50% of billing", ["50 percent"]),
    ("a 180-calendar day period", ["180 calendar day"]),
    ("30 to 60-minute sessions", ["30 to 60", "60 minute"]),
    ("a group of four children", ["4 child"]),
    ("within the last 3 years", ["3 year"]),
])
def test_quantities_keep_their_units(text, found):
    assert sorted(quantities(text)) == found


@pytest.mark.parametrize("text", [
    "refer to subsection 3.2.1", "see Subsections 5.1 and 5.2.2", "42 CFR 440.110",
    "10A NCAC 27G", "Clinical Coverage Policy 1A-27", "bill CPT code 97153",
    "https://medicaid.ncdhhs.gov/2026/08/15",
])
def test_section_numbers_and_codes_are_not_quantities(text):
    assert not quantities(text)


@pytest.mark.parametrize("text, level", [
    ("The provider shall submit", "must"), ("A plan is required", "must"),
    ("This should be documented", "should"), ("Services may be provided", "may"),
    ("Services can be provided", "may"), ("the patient's age", ""),
    ("Teacher (who must agree) attends", ""),
])
def test_force(text, level):
    assert force(text) == level


def test_two_negatives_cancel():
    assert negated("must not be billed")
    assert not negated("shall not refuse without cause")
    assert not negated("Coverage is not without limits.")
    assert not negated("cannot deny coverage without written notice")
    assert not negated("must not be denied without cause")


@pytest.mark.parametrize("text", [
    "no backdating and no stamped signatures", "not covered and never billable",
    "cannot be billed without a signed order",
    "Services provided without prior approval are not covered.",
    "must not exclude any child with no diagnosis",
    "shall not refuse", "shall not refuse a visit, and shall not bill without an order",
])
def test_repeated_negatives_stay_negated(text):
    assert negated(text)


def test_a_second_negative_is_not_reported_as_a_reversal():
    assert differences("Visits are not covered.", "Visits are not covered and never billable.") == []
    assert differences("It may be billed.", "It may not be billed without an order.") == ["adds “not”"]


def test_plain_ignores_typography_and_list_endings():
    assert plain("Provider’s  plan; and") == plain("provider's plan.")
    assert plain("Note: Refer to 5.1") == "refer to 5.1"
    assert tokens("Short- and long-term") == ("short", "and", "long", "term")


@pytest.mark.parametrize("old, new, said", [
    ("within six months", "within six calendar months", "6 months → 6 calendar months"),
    ("27 visits per year", "30 visits per year", "27 visits → 30 visits"),
    ("This should be documented", "This shall be documented", "“should” → “shall”"),
    ("Records may be kept", "Records must be kept", "“may” → “must”"),
    ("there is an expectation", "there is not an expectation", "adds “not”"),
    ("for those under 21 years of age", "for those of any age", "drops 21 years"),
    ("bill 97153 each day", "bill 97154 each day", "code 97153 → 97154"),
])
def test_differences_in_words(old, new, said):
    assert said in differences(old, new)


@pytest.mark.parametrize("old, new", [
    ("The provider must sign", "The provider shall sign"),
    ("under 21 years of age", "under 21"),
    ("no more than three visits", "no more than 3 visits"),
    ("Refer to subsection 5.2", "Refer to subsection 5.1.2"),
])
def test_wording_alone_is_not_a_difference(old, new):
    assert differences(old, new) == []


def test_a_rule_inside_a_longer_one_is_not_blamed_for_the_rest():
    short, long = "valid for one year", "valid for one year and reviewed every 90 days"
    assert differences(short, long, part="old") == []
    assert differences("valid for one year", "valid for 90 days", part="old")


def test_policy_and_statute_numbers_are_not_quantities_or_codes():
    assert not quantities("Follow Clinical Coverage Policy 1-H: Telehealth") + quantities("1-H: Telehealth")
    assert differences("Follow the Licensing Board rules", "Follow the Licensing Board rules (N.C.G.S § 90731)") == []
    assert quantities("a 1-hour visit") == {"1 hour": 1}
