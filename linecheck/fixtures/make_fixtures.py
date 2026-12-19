"""Draw the synthetic client folders LineCheck is tested on, as real PDFs.

Three clients, all invented:
  maya   - single filer with 2022 and 2023 returns; 2023 carries a short-term loss in from 2022.
  daniel - joint filers whose 2023 return was amended after a corrected 1099-B raised their loss.
  priya  - single filer whose deductions exceed income, so taxable income "would be" negative and
           the $3,000 capital loss deduction uses up none of the loss (the worksheet's line-1 edge case).

The layouts are simplified stand-ins for the IRS forms: same line numbers and meanings, one row per
line, every page marked as synthetic. The numbers are internally consistent and the carryover
worksheets follow the IRS instructions exactly (tests/test_fixtures.py re-derives them).

Run: python fixtures/make_fixtures.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import pymupdf

HERE = Path(__file__).resolve().parent
if str(HERE.parent) not in sys.path:  # run as a script: make the linecheck package importable
    sys.path.insert(0, str(HERE.parent))
from linecheck.carryover import capital_loss_carryover  # noqa: E402
from linecheck.pages import format_amount  # noqa: E402

W, H = 612, 792
LEFT, LABEL_X, BOX_LEFT, RIGHT = 50, 80, 470, 560
FONT, BOLD = "helv", "hebo"
FOOTER = "Synthetic test document for LineCheck. Simplified layout with real IRS line numbers; not an IRS form."

STD_DEDUCTION = {(2022, "Single"): 12_950, (2023, "Single"): 13_850, (2023, "Married filing jointly"): 27_700}


def _right(page, text: str, x: float, y: float, size: float, font: str = FONT) -> None:
    page.insert_text((x - pymupdf.get_text_length(text, font, size), y), text, fontsize=size, fontname=font)


def draw_page(doc, *, title, subtitle, year, who, prepared, amended, rows, notes=()):
    page = doc.new_page(width=W, height=H)
    page.insert_text((LEFT, 62), title, fontsize=15, fontname=BOLD)
    page.insert_text((LEFT, 80), subtitle, fontsize=9.5, fontname=FONT)
    page.insert_text((LEFT, 98), who, fontsize=8.5, fontname=FONT)
    _right(page, f"Tax Year {year}", RIGHT, 62, 12, BOLD)
    _right(page, ("AMENDED · " if amended else "") + f"Prepared {prepared}", RIGHT, 80, 8.5)
    page.draw_line((LEFT, 108), (RIGHT, 108), width=1.2)

    y = 136
    for row in rows:
        if isinstance(row, str):  # a part heading
            y += 4
            page.insert_text((LEFT, y), row, fontsize=9, fontname=BOLD)
            y += 20
            continue
        line, label, amount = row
        if LABEL_X + pymupdf.get_text_length(label, FONT, 8.5) > BOX_LEFT - 24:
            raise ValueError(f"label too long for one row: {label!r}")
        page.insert_text((LEFT, y), line, fontsize=8.5, fontname=BOLD)
        page.insert_text((LABEL_X, y), label, fontsize=8.5, fontname=FONT)
        page.draw_rect(pymupdf.Rect(BOX_LEFT, y - 11, RIGHT, y + 4), color=(0.55, 0.55, 0.55), width=0.5)
        if amount is not None:  # None leaves the box blank
            _right(page, format_amount(amount), RIGHT - 4, y, 8.5)
        page.draw_line((LEFT, y + 6), (BOX_LEFT - 6, y + 6), color=(0.85, 0.85, 0.85), width=0.4)
        y += 21

    if notes:
        y += 10
        for note in notes:
            page.insert_text((LEFT, y), note, fontsize=8.5, fontname=FONT)
            y += 14

    page.insert_text((LEFT, H - 30), FOOTER, fontsize=7, fontname=FONT, color=(0.4, 0.4, 0.4))
    return page


def form_1040(doc, *, year, who, status, prepared, wages, cap, other=0, adjustments=0, qbi=0):
    total = wages + cap + other
    agi = total - adjustments
    std = STD_DEDUCTION[(year, status)]
    deductions = std + qbi
    taxable = max(0, agi - deductions)
    draw_page(
        doc, title="Form 1040", subtitle="U.S. Individual Income Tax Return", year=year,
        who=f"{who} · {status}", prepared=prepared, amended=False,
        rows=[
            "Income",
            ("1z", "Wages, salaries, tips (Form W-2, box 1), total", wages),
            ("7", "Capital gain or (loss). Attach Schedule D", cap),
            ("8", "Additional income from Schedule 1, line 10", other),
            ("9", "Add lines 1z through 8. This is your total income", total),
            ("10", "Adjustments to income from Schedule 1, line 26", adjustments),
            ("11", "Subtract line 10 from line 9. This is your adjusted gross income", agi),
            "Deductions and taxable income",
            ("12", "Standard deduction or itemized deductions (from Schedule A)", std),
            ("13", "Qualified business income deduction (Form 8995)", qbi),
            ("14", "Add lines 12 and 13", deductions),
            ("15", "Taxable income. Subtract line 14 from line 11 (if zero or less, -0-)", taxable),
        ],
    )
    return agi - deductions  # worksheet line 1: taxable income as the loss it would have been


def schedule_d(doc, *, year, who, prepared, amended, st, lt, st_in=0, lt_in=0):
    """st and lt are this year's net Form 8949 totals; st_in and lt_in the carryovers in (positive)."""
    d7 = st - st_in
    d15 = lt - lt_in
    d16 = d7 + d15
    d21 = max(d16, -3_000) if d16 < 0 else None
    draw_page(
        doc, title="Schedule D (Form 1040)", subtitle="Capital Gains and Losses", year=year,
        who=who, prepared=prepared, amended=amended,
        rows=[
            "Part I  Short-Term Capital Gains and Losses",
            ("1a", "Totals from Form 8949, Box A (basis reported to the IRS)", st),
            ("6", f"Short-term capital loss carryover from {year - 1} (Carryover Worksheet line 8)", -st_in if st_in else None),
            ("7", "Net short-term capital gain or (loss). Combine lines 1a through 6", d7),
            "Part II  Long-Term Capital Gains and Losses",
            ("8a", "Totals from Form 8949, Box D (basis reported to the IRS)", lt),
            ("14", f"Long-term capital loss carryover from {year - 1} (Carryover Worksheet line 13)", -lt_in if lt_in else None),
            ("15", "Net long-term capital gain or (loss). Combine lines 8a through 14", d15),
            "Part III  Summary",
            ("16", "Combine lines 7 and 15", d16),
            ("21", "If line 16 is a loss: the smaller of that loss or (3,000)", d21),
        ],
    )
    return d7, d15, d16, d21


def worksheet(doc, *, year, who, prepared, amended, line1, d7, d15, d16, d21):
    ws = capital_loss_carryover(line1, d7, d15, d16, d21)
    L = ws.lines
    nxt = year + 1
    draw_page(
        doc, title="Capital Loss Carryover Worksheet", subtitle=f"Schedule D instructions, lines 6 and 14 · carryover to {nxt}",
        year=year, who=who, prepared=prepared, amended=amended,
        rows=[
            ("1", "Taxable income from Form 1040, line 15 (in parentheses if it would be a loss)", L.get(1)),
            ("2", "Loss from Schedule D, line 21, as a positive amount", L.get(2)),
            ("3", "Combine lines 1 and 2. If zero or less, enter -0-", L.get(3)),
            ("4", "Smaller of line 2 or line 3", L.get(4)),
            ("5", "Loss from Schedule D, line 7, as a positive amount", L.get(5)),
            ("6", "Gain from Schedule D, line 15. If a loss, enter -0-", L.get(6)),
            ("7", "Add lines 4 and 6", L.get(7)),
            ("8", f"Short-term capital loss carryover for {nxt}. Line 5 minus line 7", ws.short_term),
            ("9", "Loss from Schedule D, line 15, as a positive amount", L.get(9)),
            ("10", "Gain from Schedule D, line 7. If a loss, enter -0-", L.get(10)),
            ("11", "Subtract line 5 from line 4. If zero or less, enter -0-", L.get(11)),
            ("12", "Add lines 10 and 11", L.get(12)),
            ("13", f"Long-term capital loss carryover for {nxt}. Line 9 minus line 12", ws.long_term),
        ],
    )
    return ws


def return_package(path: Path, *, year, who, status, prepared, wages, st, lt, st_in=0, lt_in=0, adjustments=0):
    doc = pymupdf.open()
    st_total = st - st_in
    lt_total = lt - lt_in
    net = st_total + lt_total
    cap = max(net, -3_000)
    line1 = form_1040(doc, year=year, who=who, status=status, prepared=prepared, wages=wages, cap=cap, adjustments=adjustments)
    d = schedule_d(doc, year=year, who=who, prepared=prepared, amended=False, st=st, lt=lt, st_in=st_in, lt_in=lt_in)
    ws = worksheet(doc, year=year, who=who, prepared=prepared, amended=False, line1=line1, d7=d[0], d15=d[1], d16=d[2], d21=d[3])
    _save(doc, path)
    return line1, ws


def _save(doc, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    doc.set_metadata({"title": path.stem, "producer": "LineCheck fixtures", "creationDate": "", "modDate": ""})
    doc.save(path, garbage=4, deflate=True, no_new_id=True)
    doc.close()


def build(out: Path) -> None:
    clients = out / "clients"

    # Maya Chen: 2022 leaves a 4,100 short-term carryover into 2023.
    maya = "Maya Chen"
    return_package(clients / "maya" / "2022_return.pdf", year=2022, who=maya, status="Single", prepared="2023-03-28",
                   wages=174_400, st=-7_100, lt=0)
    return_package(clients / "maya" / "2023_return.pdf", year=2023, who=maya, status="Single", prepared="2024-04-02",
                   wages=188_850, st=-8_300, st_in=4_100, lt=-6_000, adjustments=3_850)

    # Daniel and Ada Okafor: original 2023 return, then an amendment after a corrected 1099-B.
    okafor = "Daniel & Ada Okafor"
    line1, _ = return_package(clients / "daniel" / "2023_return.pdf", year=2023, who=okafor, status="Married filing jointly",
                              prepared="2024-04-10", wages=313_000, st=-2_000, lt=-21_500)
    doc = pymupdf.open()
    draw_page(
        doc, title="Form 1040-X", subtitle="Amended U.S. Individual Income Tax Return", year=2023,
        who=f"{okafor} · Married filing jointly", prepared="2024-09-12", amended=True,
        rows=[
            "Part I  Amounts (column C, correct amount)",
            ("1", "Adjusted gross income", 310_000),
            ("2", "Itemized deductions or standard deduction", 27_700),
            ("5", "Taxable income. Subtract line 4b from line 3", 282_300),
        ],
        notes=[
            "Part II  Explanation of changes",
            "A corrected Form 1099-B from the broker, dated 2024-08-30, adds 13,300 of cost basis to RSU lots",
            "first reported without basis. Net long-term loss rises from (21,500) to (34,800). The capital loss",
            "deduction stays at (3,000), so AGI and tax don't change; the carryover to 2024 rises. Amended",
            "Schedule D and Capital Loss Carryover Worksheet attached.",
        ],
    )
    d = schedule_d(doc, year=2023, who=okafor, prepared="2024-09-12", amended=True, st=-2_000, lt=-34_800)
    worksheet(doc, year=2023, who=okafor, prepared="2024-09-12", amended=True, line1=line1, d7=d[0], d15=d[1], d16=d[2], d21=d[3])
    _save(doc, clients / "daniel" / "2023_amended_return.pdf")

    # Priya Raman: deductions exceed income, so worksheet line 1 is negative.
    return_package(clients / "priya" / "2023_return.pdf", year=2023, who="Priya Raman", status="Single", prepared="2024-03-15",
                   wages=12_200, st=-1_200, lt=-8_800)


if __name__ == "__main__":
    build(HERE)
    for pdf in sorted((HERE / "clients").rglob("*.pdf")):
        print(pdf.relative_to(HERE))
