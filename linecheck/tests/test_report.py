"""The report builds, shows the headline numbers, and links only files that exist."""

import re

import pytest

from linecheck import report
from linecheck.harness import FIXTURES, ROOT, Result, load_questions
from linecheck.pages import Page, load_folder
from linecheck.verify import Attempt, Citation, verify


def test_report_builds(tmp_path, monkeypatch):
    monkeypatch.setattr(report, "ASSETS", tmp_path / "assets")
    monkeypatch.setattr(report, "ROOT", tmp_path)
    out = report.build()
    html = out.read_text(encoding="utf-8")
    assert "13 of 25" in html and "0 of 25" in html and "scripted" in html
    for src in re.findall(r'<img src="([^"]+)"', html):
        assert (tmp_path / src).is_file(), src
    for href in re.findall(r'href="(fixtures/[^"]+)"', html):
        assert (ROOT / href).is_file(), href
    assert html.count('<article class="question"') == 5
    assert html.count('<li class="attempt') == 25


def test_link_preview(tmp_path, monkeypatch):
    monkeypatch.setattr(report, "ASSETS", tmp_path / "assets")
    monkeypatch.setattr(report, "ROOT", tmp_path)
    html = report.build().read_text(encoding="utf-8")
    meta = dict(re.findall(r'<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"', html))
    assert meta["og:url"] == report.PAGE_URL
    assert meta["twitter:card"] == "summary_large_image"
    assert meta["og:title"] and meta["og:description"]
    image = meta["og:image"]
    assert image.startswith(report.PAGE_URL)
    preview = ROOT / image.removeprefix(report.PAGE_URL)
    assert preview.is_file()
    assert preview.read_bytes()[:3] == b"\xff\xd8\xff"  # JPEG, as og:image:type says
    assert preview.stat().st_size < 300_000



@pytest.fixture
def assets(tmp_path, monkeypatch):
    monkeypatch.setattr(report, "ASSETS", tmp_path / "assets")
    return tmp_path / "assets"


def test_safe_names_keep_normal_names_and_strip_the_rest():
    assert report._safe("2023_amended_return") == "2023_amended_return"
    assert report._safe("1z") == "1z"
    assert report._safe("../../evil") == "evil"
    for odd in ("", "..", "/", "x" * 41):
        safe = report._safe(odd)
        assert re.fullmatch(r"h[0-9a-f]{10}", safe), (odd, safe)


def test_rendered_images_stay_in_assets(assets):
    page = next(p for p in load_folder(FIXTURES / "clients" / "maya") if p.number == 3)
    name, width, height = report.render_page(page, [("../../evil", False), ("8", True)], "../client")
    assert "/" not in name and ".." not in name
    assert (assets / name).is_file() and (assets / name).resolve().parent == assets.resolve()
    assert width > 0 and height > 0
    # A second call reads the size back from the cached file.
    assert report.render_page(page, [("../../evil", False), ("8", True)], "../client") == (name, width, height)


def test_page_without_a_file_has_no_image(assets):
    assert report.render_page(Page("loose.pdf", 1, []), [("8", True)], "maya") is None
    q = next(q for q in load_questions(FIXTURES / "questions.json") if q.id == "maya-carryover")
    loose = Page("loose.pdf", 1, [])
    a = Attempt(-15_400, (Citation("loose.pdf", 1, "8", 9_400),))
    html = report.figures(Result(q, [loose], [a], [verify(q, a, [loose])]), a, verify(q, a, [loose]))
    assert "No image" in html and "<img" not in html and "tax year unreadable" in html


def test_figures_list_each_line_once_and_size_the_image(assets):
    q = next(q for q in load_questions(FIXTURES / "questions.json") if q.id == "maya-carryover")
    pages = load_folder(FIXTURES / "clients" / "maya")
    cites = tuple(Citation("2023_return.pdf", 3, line, v) for line, v in [("1", 168_150), ("8", 9_400), ("8", 9_400), ("13", 6_000)])
    a = Attempt(-15_400, cites)
    v = verify(q, a, pages)
    html = report.figures(Result(q, pages, [a], [v]), a, v)
    assert "line 1, line 8 and line 13 outlined" in html
    assert re.search(r'<img [^>]*width="825" height="\d+"', html)


def test_urls_encode_each_segment():
    assert report._url("fixtures", "clients", "a b", "x&y.pdf") == "fixtures/clients/a%20b/x%26y.pdf"
    assert report._url("assets", "a/b\"><script>.png") == "assets/a%2Fb%22%3E%3Cscript%3E.png"


@pytest.fixture(scope="module")
def page(tmp_path_factory):
    """The built page, once for the UI checks below."""
    tmp = tmp_path_factory.mktemp("site")
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(report, "ASSETS", tmp / "assets")
        mp.setattr(report, "ROOT", tmp)
        return report.build().read_text(encoding="utf-8")


def _article(html, qid):
    return html.split(f'<article class="question" id="{qid}">', 1)[1].split("</article>", 1)[0]


def _attempts(article):
    return re.findall(r'<li class="attempt[^"]*">.*?</li>\n?(?=<li class="attempt|</ol>)', article, flags=re.S)


def test_only_the_signature_failure_starts_open(page):
    assert page.count("<details open>") == 1
    attempts = _attempts(_article(page, "maya-carryover"))
    assert len(attempts) == 5
    assert "<details open>" in attempts[1] and 'class="attempt reject"' in attempts[1]


def test_the_returned_attempt_is_marked_for_each_decided_question(page):
    assert page.count(" is-returned") == 4 and page.count('<span class="ret">Returned</span>') == 4
    assert "is-returned" not in _article(page, "priya-taxable")  # routed: nothing returned
    for qid in ("maya-carryover", "daniel-carryover", "priya-carryover", "maya-agi"):
        marked = [a for a in _attempts(_article(page, qid)) if "is-returned" in a]
        assert len(marked) == 1 and 'class="attempt accept is-returned"' in marked[0], qid


def test_hero_pieces_have_no_scroll_reveal(page):
    hero = page.split('<div class="hero-inner">', 1)[1].split('<section id="why">', 1)[0]
    assert not re.search(r'class="[^"]*\brv\b', hero)


def test_every_page_image_opens_full_size(page):
    links = re.findall(r'<a class="fig-link" href="([^"]+)"[^>]*><img src="([^"]+)"', page)
    assert links and len(links) == page.count("<img ")
    assert all(href == src for href, src in links)
