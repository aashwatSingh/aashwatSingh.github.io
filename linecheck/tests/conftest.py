import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from linecheck.pages import Page, Word, format_amount  # noqa: E402


def make_page(header: str, rows=(), doc: str = "test.pdf", number: int = 1, footer: str = "") -> Page:
    """A page built from words, laid out the way the fixture PDFs are: header band at the top, line numbers
    in the left margin, labels after them, amounts in the right column, an optional footer at the bottom."""
    words = []
    x = 50.0
    for t in header.split():
        words.append(Word(t, x, 50, x + 6 * len(t), 60))
        x += 6 * len(t) + 4
    y = 140.0
    for line, label, amount in rows:
        words.append(Word(line, 50, y, 60, y + 9))
        lx = 80.0
        for t in label.split():
            words.append(Word(t, lx, y, lx + 5 * len(t), y + 9))
            lx += 5 * len(t) + 3
        if amount is not None:
            words.append(Word(format_amount(amount), 500, y, 540, y + 9))
        y += 21
    if footer:
        fx = 50.0
        for t in footer.split():
            words.append(Word(t, fx, 755, fx + 5 * len(t), 764))
            fx += 5 * len(t) + 3
    return Page(doc, number, words)


@pytest.fixture
def fake_page():
    return make_page
