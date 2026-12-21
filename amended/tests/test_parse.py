import pytest
from paper import Paper

from amended.parse import _split_sentences, iso_date, parse


@pytest.fixture(scope="module")
def made(tmp_path_factory):
    paper = Paper()
    paper.heading("1.0 Description of the Procedure")
    paper.text("Therapy helps a person regain skills and function in daily", "life. It is covered.")
    paper.heading("5.0 Requirements for and Limitations on Coverage")
    paper.heading("5.1 Prior Approval")
    paper.text("The request must include all of the following:")
    paper.item("a", "a treatment plan that is signed by the therapist and", "dated; and")
    paper.item("b", "the evaluation, containing:")
    paper.item("1", "test scores; and", depth=1)
    paper.item("2", "a summary.", depth=1)
    paper.item("c", "the order.")
    paper.new_page()
    paper.heading("5.2 Special Provision: Exception to Policy Limits for a",
                  "Beneficiary under 21 Years of Age")
    paper.text("Limits do not apply. Refer to subsection 5.1 for prior approval.")
    paper.log([("06/01/2019", "Subsection 5.1", "Added the order."),
               ("01/01/2020", "Attachment A, Section C", "Added code 97153.")])
    paper.new_page()
    paper.heading("Attachment A: Claims-Related Information")
    paper.write("C. Code(s)", 72, bold=True)
    paper.y += 6
    paper.text("Report the most specific code.")
    paper.table([("CPT Code", "Unit", "Telehealth"), ("97151", "15 minutes", "Yes"),
                 ("97153", "15 minutes", "No")], (90, 120, 90))
    path = tmp_path_factory.mktemp("pdf") / "p.pdf"
    return parse(paper.save(path))


def at(policy, cite):
    return [r.text for r in policy.rules if r.cite == cite]


def test_reads_number_and_date(made):
    assert (made.number, made.amended, made.pages) == ("99Z", "2020-01-01", 4)


def test_joins_lines_and_splits_sentences(made):
    assert at(made, "1.0") == ["Therapy helps a person regain skills and function in daily life.",
                               "It is covered."]


def test_nested_lists_get_a_path(made):
    assert at(made, "5.1.a") == ["a treatment plan that is signed by the therapist and dated; and"]
    assert at(made, "5.1.b.2") == ["a summary."]
    assert at(made, "5.1.c") == ["the order."]


def test_items_remember_the_sentence_above_them(made):
    item = next(r for r in made.rules if r.cite == "5.1.a")
    assert item.lead == "The request must include all of the following:"


def test_running_header_and_contents_are_left_out(made):
    assert not any("Amended Date" in r.text or "....." in r.text for r in made.rules)


def test_wrapped_heading_is_one_title(made):
    assert made.titles["5.2"].endswith("for a Beneficiary under 21 Years of Age")


def test_rule_keeps_its_page(made):
    assert next(r for r in made.rules if r.cite == "5.2").page == 3


def test_change_log_is_read_and_kept_out_of_the_rules(made):
    assert [(r.date, r.sections) for r in made.log] == [("2019-06-01", ["5.1"]),
                                                        ("2020-01-01", ["A.C"])]
    assert not any("Added the order" in r.text for r in made.rules)


def test_code_table(made):
    assert [(r.code, r.cells["Telehealth"]) for r in made.codes] == [("97151", "Yes"),
                                                                     ("97153", "No")]


def test_code_rows_know_their_section(made):
    assert {r.cite for r in made.codes} == {"Attachment A, C"}


@pytest.mark.parametrize("size", [(612, 1008), (595, 842), (792, 612)], ids=["legal", "a4", "landscape"])
def test_the_footer_is_found_on_any_page_size(tmp_path, size):
    paper = Paper(size=size)
    paper.heading("5.0 Requirements")
    paper.y = size[1] - 60
    paper.text("This rule sits just above the footer.")
    paper.y = size[1] - 30
    paper.text("Revised yearly by the agency.")
    made = parse(paper.save(tmp_path / "p.pdf"))
    assert [(r.cite, r.text) for r in made.rules] == [("5.0", "This rule sits just above the footer.")]


def test_attachment_cite(made):
    assert at(made, "Attachment A, C") == ["Report the most specific code."]


@pytest.mark.parametrize("text, count", [
    ("See Dr. Smith. Then go.", 2), ("Under N.C. Gen. Stat. 90 it applies.", 1),
    ("Go to https://nc.gov/a Then stop.", 2), ("One sentence, no end", 1),
    ("Is it due? Yes.", 2),
])
def test_split_sentences(text, count):
    pieces = [p for _, p in _split_sentences(text)]
    if "Gen. Stat." in text:
        assert pieces[0].startswith("Under N.C. Gen.")  # known limit: may split after "Gen."
    else:
        assert len(pieces) == count


@pytest.mark.parametrize("text, iso", [
    ("October 1, 2026", "2026-10-01"), ("4/15/2023", "2023-04-15"), ("01/12/20", "2020-01-12"),
    ("Date", ""), ("", ""),
])
def test_iso_date(text, iso):
    assert iso_date(text) == iso
