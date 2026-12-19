"""The report builds, shows the headline numbers, and links only files that exist."""

import re

from linecheck import report
from linecheck.harness import ROOT


def test_report_builds(tmp_path, monkeypatch):
    monkeypatch.setattr(report, "ASSETS", tmp_path / "assets")
    monkeypatch.setattr(report, "ROOT", tmp_path)
    out = report.build()
    html = out.read_text()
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
    html = report.build().read_text()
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
