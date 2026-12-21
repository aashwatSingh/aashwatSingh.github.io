from __future__ import annotations

import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "tests")]

from amended.compare import compare  # noqa: E402
from amended.parse import Policy, Rule, parse  # noqa: E402

REAL = ["nc-10a-2020-01-12", "nc-10a-2026-10-01", "nc-8f-2020-12-01", "nc-8f-2026-08-01"]


@pytest.fixture(scope="session")
def real():
    """The four real PDFs, parsed once and in parallel. Skipped when not fetched."""
    paths = [ROOT / "data" / f"{name}.pdf" for name in REAL]
    if not all(p.exists() for p in paths):
        pytest.skip("run fetch.py to download the policy PDFs")
    with ProcessPoolExecutor(4) as pool:
        return dict(zip(REAL, pool.map(parse, paths)))


@pytest.fixture(scope="session")
def therapy(real):
    old, new = real[REAL[0]], real[REAL[1]]
    return old, new, compare(old, new)


@pytest.fixture(scope="session")
def aba(real):
    old, new = real[REAL[2]], real[REAL[3]]
    return old, new, compare(old, new)


@pytest.fixture
def policy():
    """Build a Policy from (section, text) pairs without a PDF."""
    def make(*rules, titles=None):
        made = Policy("99Z", "2020-01-01", 1)
        for key, row in enumerate(rules):
            section, body, *rest = row
            made.rules.append(Rule(key, section, (titles or {}).get(section, "Title"),
                                   rest[0] if rest else "", body, 1,
                                   rest[1] if len(rest) > 1 else ""))
            made.titles.setdefault(section, (titles or {}).get(section, "Title"))
        made.titles.update(titles or {})
        return made
    return make
