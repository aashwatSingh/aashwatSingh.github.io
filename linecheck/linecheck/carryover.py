"""The IRS Capital Loss Carryover Worksheet (Schedule D instructions, lines 6 and 14).

Inputs are signed the way Schedule D prints them: losses are negative. The worksheet itself
works in positive amounts, so the carryovers come back positive, as they appear on lines 8 and 13.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Carryover:
    short_term: int
    long_term: int
    lines: dict[int, int] = field(default_factory=dict)

    @property
    def total(self) -> int:
        return self.short_term + self.long_term


def capital_loss_carryover(line1: int, d7: int, d15: int, d16: int, d21: int) -> Carryover:
    """Run the worksheet.

    line1: Form 1040 line 15 for the year, as the loss it would have been if the form allowed
           a negative number (that is, line 11 minus line 14, not floored at zero).
    d7, d15, d16, d21: Schedule D lines 7, 15, 16 and 21 for the same year.
    """
    # The worksheet only applies when line 21 is a loss and either it is smaller than the line 16
    # loss or taxable income would have been negative. Otherwise there is nothing to carry.
    if d21 >= 0 or d16 >= 0:
        return Carryover(0, 0)
    if not (-d21 < -d16 or line1 < 0):
        return Carryover(0, 0)

    ws: dict[int, int] = {}
    ws[1] = line1
    ws[2] = -d21
    ws[3] = max(0, ws[1] + ws[2])
    ws[4] = min(ws[2], ws[3])

    # Lines 5 to 8: only when line 7 is a loss. Otherwise line 5 is zero and we go to line 9.
    if d7 < 0:
        ws[5] = -d7
        ws[6] = max(0, d15)
        ws[7] = ws[4] + ws[6]
        ws[8] = max(0, ws[5] - ws[7])
    else:
        ws[5] = 0

    # Lines 9 to 13: only when line 15 is a loss.
    if d15 < 0:
        ws[9] = -d15
        ws[10] = max(0, d7)
        ws[11] = max(0, ws[4] - ws[5])
        ws[12] = ws[10] + ws[11]
        ws[13] = max(0, ws[9] - ws[12])

    return Carryover(ws.get(8, 0), ws.get(13, 0), ws)
