"""Reading form, year, version and lines from the word stream of each page."""

import pytest

from linecheck.harness import FIXTURES
from linecheck.pages import format_amount, load_folder, load_pdf, newest, parse_amount, superseded_by


@pytest.mark.parametrize(
    "text, value",
    [("1,200", 1200), ("(1,200)", -1200), ("-1,200", -1200), ("-0-", 0), ("", 0), ("0", 0),
     ("(1,200", None), ("1,200)", None), ("12a", None), ("n/a", None)],
)
def test_parse_amount(text, value):
    assert parse_amount(text) == value


@pytest.mark.parametrize("value", [-15_400, -1, 0, 7, 182_000])
def test_format_round_trips(value):
    assert parse_amount(format_amount(value)) == value


@pytest.fixture(scope="module")
def maya():
    return load_folder(FIXTURES / "clients" / "maya")


@pytest.fixture(scope="module")
def daniel():
    return load_folder(FIXTURES / "clients" / "daniel")


def test_headers(maya):
    got = [(p.doc, p.number, p.form, p.year, p.amended) for p in maya]
    assert got == [
        ("2022_return.pdf", 1, "form_1040", 2022, False),
        ("2022_return.pdf", 2, "schedule_d", 2022, False),
        ("2022_return.pdf", 3, "carryover_worksheet", 2022, False),
        ("2023_return.pdf", 1, "form_1040", 2023, False),
        ("2023_return.pdf", 2, "schedule_d", 2023, False),
        ("2023_return.pdf", 3, "carryover_worksheet", 2023, False),
    ]


def test_rows(maya):
    ws = next(p for p in maya if p.form == "carryover_worksheet" and p.year == 2023)
    assert [ws.value(str(n)) for n in range(1, 14)] == [168_150, 3_000, 171_150, 3_000, 12_400, 0, 3_000, 9_400,
                                                         6_000, 0, 0, 0, 6_000]
    assert ws.rows["8"].label.startswith("Short-term capital loss carryover for 2024")
    assert ws.rows["13"].label.startswith("Long-term capital loss carryover for 2024")
    d = next(p for p in maya if p.form == "schedule_d" and p.year == 2023)
    assert d.rows["14"].amount_text == "" and d.value("14") == 0  # a blank box reads as zero
    assert d.value("1a") == -8_300 and d.value("6") == -4_100


def test_amended_return_supersedes_original(daniel):
    original = next(p for p in daniel if p.doc == "2023_return.pdf" and p.form == "carryover_worksheet")
    amended = newest(daniel, "carryover_worksheet", 2023)
    assert amended.doc == "2023_amended_return.pdf" and amended.amended and amended.prepared == "2024-09-12"
    assert superseded_by(original, daniel) is amended
    assert superseded_by(amended, daniel) is None
    # The 1040-X page is amended, but no Form 1040 was refiled, so the original 1040 stays current.
    form_1040 = next(p for p in daniel if p.form == "form_1040")
    assert superseded_by(form_1040, daniel) is None


def test_form_comes_from_the_page_not_the_file_name(tmp_path, daniel):
    import shutil

    src = FIXTURES / "clients" / "daniel" / "2023_amended_return.pdf"
    misleading = tmp_path / "2021_form_1040.pdf"
    shutil.copy(src, misleading)
    pages = load_pdf(misleading)
    assert [(p.form, p.year) for p in pages] == [("form_1040x", 2023), ("schedule_d", 2023), ("carryover_worksheet", 2023)]
