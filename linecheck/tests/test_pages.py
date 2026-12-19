"""Reading form, year, version and lines from the word stream of each page."""

import shutil

import pymupdf
import pytest

from linecheck.harness import FIXTURES
from linecheck.pages import (AmbiguousVersion, format_amount, load_folder, load_pdf, newest, parse_amount,
                             superseded_by)


@pytest.mark.parametrize(
    "text, value",
    [("1,200", 1200), ("(1,200)", -1200), ("-1,200", -1200), ("-0-", 0), ("", 0), ("0", 0), ("1200", 1200),
     ("1,234,567", 1_234_567), ("(1,200", None), ("1,200)", None), ("12a", None), ("n/a", None),
     # Comma-only, doubly negative and badly grouped amounts are unreadable, not crashes or misreads.
     (",", None), (",,,", None), ("(-1,200)", None), ("--1,200", None), ("1,20", None), ("12,34,567", None),
     ("1,2000", None), ("()", None)],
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


def test_year_ignores_the_preparation_date(fake_page):
    assert fake_page("Schedule D (Form 1040) Prepared 2024-04-02 2023").year == 2023
    assert fake_page("Schedule D (Form 1040) Prepared 2024-04-02").year is None
    assert fake_page("Form 1040 Prepared 2024-04-02 Tax Year 2023").year == 2023


@pytest.mark.parametrize(
    "header, form",
    [("Form 1040 U.S. Individual Income Tax Return Tax Year 2023", "form_1040"),
     ("Form 1040-SR U.S. Tax Return for Seniors Tax Year 2023", None),
     ("Form 1040-NR U.S. Nonresident Alien Income Tax Return Tax Year 2023", None),
     ("Form 1040-X Amended U.S. Individual Income Tax Return Tax Year 2023", "form_1040x"),
     ("Schedule D (Form 1040) Capital Gains and Losses Tax Year 2023", "schedule_d")],
)
def test_form_needs_the_whole_title(fake_page, header, form):
    assert fake_page(header).form == form


@pytest.mark.parametrize(
    "header, amended",
    [("Schedule D (Form 1040) Tax Year 2023 AMENDED · Prepared 2024-09-12", True),
     ("Schedule D (Form 1040) Tax Year 2023 Amended", True),
     ("Schedule D (Form 1040) Tax Year 2023 Not amended Prepared 2024-04-10", False),
     ("Schedule D (Form 1040) Tax Year 2023 Prepared 2024-04-10", False),
     ("Form 1040-X Tax Year 2023 Prepared 2024-09-12", True)],
)
def test_amended_is_read_as_a_word(fake_page, header, amended):
    assert fake_page(header).amended is amended


def test_footer_text_is_not_a_line(fake_page):
    page = fake_page("Form 1040 Tax Year 2023", [("11", "Adjusted gross income", 182_000)], footer="9 Synthetic footer 999")
    assert set(page.rows) == {"11"}


def test_two_documents_tied_for_newest_are_ambiguous(tmp_path, daniel):
    src = FIXTURES / "clients" / "daniel"
    shutil.copy(src / "2023_return.pdf", tmp_path / "2023_return.pdf")
    shutil.copy(src / "2023_amended_return.pdf", tmp_path / "2023_amended_return.pdf")
    shutil.copy(src / "2023_amended_return.pdf", tmp_path / "2023_amended_return_copy.pdf")
    pages = load_folder(tmp_path)
    with pytest.raises(AmbiguousVersion, match="both claim to be the current"):
        newest(pages, "carryover_worksheet", 2023)
    # The Form 1040 isn't in the amended files, so it is still unambiguous.
    assert newest(pages, "form_1040", 2023).doc == "2023_return.pdf"


def test_load_folder_finds_pdf_in_any_case(tmp_path):
    shutil.copy(FIXTURES / "clients" / "priya" / "2023_return.pdf", tmp_path / "2023_RETURN.PDF")
    (tmp_path / "notes.txt").write_text("not a return", encoding="utf-8")
    assert {p.doc for p in load_folder(tmp_path)} == {"2023_RETURN.PDF"}


def test_unreadable_pdfs_are_refused_not_skipped(tmp_path):
    fake = tmp_path / "fake.pdf"
    fake.write_text("not a pdf", encoding="utf-8")
    with pytest.raises(ValueError, match="isn't a readable PDF"):
        load_pdf(fake)

    locked = tmp_path / "locked.pdf"
    doc = pymupdf.open()
    doc.new_page()
    doc.save(locked, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="user", owner_pw="owner")
    doc.close()
    with pytest.raises(ValueError, match="password-protected"):
        load_pdf(locked)

    real = FIXTURES / "clients" / "maya" / "2023_return.pdf"
    with pytest.raises(ValueError, match="the limit is 100"):
        load_pdf(real, max_bytes=100)
    with pytest.raises(ValueError, match="has 3 pages; the limit is 2"):
        load_pdf(real, max_pages=2)
