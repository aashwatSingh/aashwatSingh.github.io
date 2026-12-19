"""The checked-in PDFs match the generator, and every worksheet in them follows the IRS instructions."""

import importlib.util
from functools import cache

import pytest

from linecheck.carryover import capital_loss_carryover
from linecheck.harness import FIXTURES
from linecheck.pages import load_folder

CLIENTS = ["maya", "daniel", "priya"]


@cache  # load the generator once, not once per parametrized run
def _make_fixtures():
    spec = importlib.util.spec_from_file_location("make_fixtures", FIXTURES / "make_fixtures.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _snapshot(pages):
    return [(p.doc, p.number, p.form, p.year, p.version, {k: (r.label, r.amount_text) for k, r in p.rows.items()})
            for p in pages]


@pytest.mark.parametrize("client", CLIENTS)
def test_regenerated_fixtures_match(tmp_path, client):
    _make_fixtures().build(tmp_path)
    assert _snapshot(load_folder(tmp_path / "clients" / client)) == _snapshot(load_folder(FIXTURES / "clients" / client))


@pytest.mark.parametrize("client", CLIENTS)
def test_worksheets_rederive(client):
    pages = load_folder(FIXTURES / "clients" / client)
    for ws in (p for p in pages if p.form == "carryover_worksheet"):
        same = [p for p in pages if p.doc == ws.doc and p.year == ws.year]
        d = next(p for p in same if p.form == "schedule_d")
        f = next((p for p in same if p.form == "form_1040"), None)
        line1 = ws.value("1")
        if f is not None:
            assert line1 == f.value("11") - f.value("14")
        got = capital_loss_carryover(line1, d.value("7"), d.value("15"), d.value("16"), d.value("21"))
        assert ws.value("8") == got.short_term and ws.value("13") == got.long_term, ws.cite()


@pytest.mark.parametrize("client", CLIENTS)
def test_every_page_is_marked_synthetic(client):
    for p in load_folder(FIXTURES / "clients" / client):
        assert "Synthetic test document" in " ".join(w.text for w in p.words), p.cite()
