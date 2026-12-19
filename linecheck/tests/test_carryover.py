"""The worksheet against hand-worked cases, including the three fixture clients."""

import pytest

from linecheck.carryover import capital_loss_carryover


@pytest.mark.parametrize(
    "name, args, short, long",
    [
        # line1, d7, d15, d16, d21
        ("maya 2023: short-term loss larger than the deduction", (168_150, -12_400, -6_000, -18_400, -3_000), 9_400, 6_000),
        ("daniel 2023 amended", (282_300, -2_000, -34_800, -36_800, -3_000), 0, 33_800),
        ("priya 2023: taxable income would be negative", (-4_650, -1_200, -8_800, -10_000, -3_000), 1_200, 8_800),
        ("short-term loss offset by a long-term gain", (50_000, -10_000, 4_000, -6_000, -3_000), 3_000, 0),
        ("long-term loss offset by a short-term gain", (50_000, 4_000, -10_000, -6_000, -3_000), 0, 3_000),
    ],
)
def test_worksheet(name, args, short, long):
    ws = capital_loss_carryover(*args)
    assert (ws.short_term, ws.long_term) == (short, long), name
    assert ws.total == short + long


def test_worksheet_lines_for_maya():
    ws = capital_loss_carryover(168_150, -12_400, -6_000, -18_400, -3_000)
    assert ws.lines == {1: 168_150, 2: 3_000, 3: 171_150, 4: 3_000, 5: 12_400, 6: 0, 7: 3_000, 8: 9_400,
                        9: 6_000, 10: 0, 11: 0, 12: 0, 13: 6_000}


@pytest.mark.parametrize(
    "args",
    [
        (50_000, 2_000, 3_000, 5_000, 5_000),   # a net gain: nothing to carry
        (50_000, -1_000, -1_000, -2_000, -2_000),  # a loss the deduction covers in full
        (50_000, 0, 0, 0, 0),
    ],
)
def test_nothing_to_carry(args):
    assert capital_loss_carryover(*args).total == 0


def test_negative_taxable_income_limits_the_deduction_used():
    # Taxable income would be (500), so only 1,500 of the 2,000 deduction lowered tax; 500 carries
    # even though line 21 equals line 16.
    ws = capital_loss_carryover(-500, -2_000, 0, -2_000, -2_000)
    assert (ws.short_term, ws.long_term) == (500, 0)
    assert ws.lines[3] == 1_500 and ws.lines[4] == 1_500
