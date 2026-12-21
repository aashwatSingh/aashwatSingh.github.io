"""index.html makes claims in plain text. Each one has to match the reports it is drawn from."""

import json
import re
from html import unescape
from pathlib import Path

import pytest

HERE = Path(__file__).parent.parent
PAGE = (HERE / "index.html").read_text(encoding="utf-8")
REPORTS = {name: json.loads((HERE / "report" / f"{name}.json").read_text(encoding="utf-8"))
           for name in ("8f", "10a")}


def plain(html: str) -> str:
    return unescape(re.sub(r"<[^>]+>", "", html)).strip()


def spreads():
    for name, body in re.findall(r'<div class="spread" data-only="(\w+)">(.*?)</div>\s*</div>', PAGE, re.S):
        for side, leaf in re.findall(r'<div class="leaf (old|new)">(.*?)(?=<div class="leaf|\Z)', body, re.S):
            where = re.search(r"</h2><p>Section (\S+), page (\d+)</p>", leaf)
            yield name, side, where[1], int(where[2]), plain(re.search(r"<blockquote>(.*?)</blockquote>", leaf, re.S)[1])


@pytest.mark.parametrize("name, side, cite, page, quote", list(spreads()))
def test_quotes_at_the_top_are_in_the_policy(name, side, cite, page, quote):
    rules = [c[side] for c in REPORTS[name]["changes"] if c[side]]
    assert any(r["cite"] == cite and r["page"] == page and r["text"].startswith(quote.rstrip("….")) for r in rules)


def test_there_are_two_quotes_for_each_policy():
    assert [(n, s) for n, s, *_ in spreads()] == [("8f", "old"), ("8f", "new"), ("10a", "old"), ("10a", "new")]


def test_scores_in_the_text():
    found = {name: f"{r['score']['found']} of {len(r['score']['claims'])}" for name, r in REPORTS.items()}
    row = re.search(r"that Amended found</th><td>(.*?)</td><td>(.*?)</td>", PAGE)
    assert [row[1], row[2]] == [found["8f"], found["10a"]]
    assert f"{sum(len(r['score']['claims']) for r in REPORTS.values())} claims a program can check" in PAGE


def test_hand_checked_total_matches_the_report():
    counts = REPORTS["8f"]["counts"]
    assert f"<td>139 of {counts['changed'] + counts['reworded']}</td>" in PAGE


def test_every_adult_visit_limit_is_thirty():
    limits = [c["new"] for c in REPORTS["10a"]["changes"] if c["new"] and re.fullmatch(r"5\.3\.[a-d]", c["new"]["cite"])]
    assert len(limits) == 4 and all("maximum of 30 treatment visits" in r["text"] for r in limits)


def test_page_is_self_contained():
    loaded = re.findall(r'(?:src|href)="([^"]+)"', re.sub(r"<a [^>]+>", "", PAGE)) + re.findall(r"url\(([^)]+)\)", PAGE)
    assert not [u for u in loaded if u.startswith(("http", "//"))]
    assert all((HERE / u).exists() for u in loaded if not u.startswith(("data:", "#")))
