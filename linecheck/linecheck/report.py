"""Build index.html: the results, every attempt with its checks, and the cited pages with the rows marked.

Run: python -m linecheck.report
"""

from __future__ import annotations

import hashlib
import html
import re
from pathlib import Path
from urllib.parse import quote

import pymupdf

from .harness import ROOT, Result, run, summarize
from .pages import Page, format_amount
from .verify import Attempt, Check, Verdict

ASSETS = ROOT / "assets"
STATIC = Path(__file__).resolve().parent / "static"  # the page's CSS and JS, inlined at build time
SOURCE = "https://github.com/aashwatSingh/aashwatSingh.github.io/tree/main/linecheck"  # default branch
TAXBENCH = "https://www.rivet.tax/taxbench"
PAGE_URL = "https://aashwatsingh.github.io/linecheck/"
PREVIEW = "assets/social/preview.jpg"
TITLE = "LineCheck: make an AI’s tax numbers show their source"
DESCRIPTION = ("A verifier that checks every number an AI pulls from a tax return against the page it cites, "
               "before a preparer sees it.")
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
        "%3Crect width='32' height='32' rx='7' fill='%230d1012'/%3E"
        "%3Cpath d='M9 16.5l4.5 4.5L23 11' fill='none' stroke='%2395e0e4' stroke-width='3' "
        "stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")

CHECK_TITLES = {
    "grounded": "Grounded",
    "found": "Page exists",
    "form": "Form",
    "tax_year": "Tax year",
    "current_version": "Current version",
    "line": "Line",
    "value": "Value",
    "complete": "Complete",
    "adds_up": "Adds up",
    "recomputed": "Recomputed",
    "abstained": "Abstained",
}

OPEN_BY_DEFAULT = ("maya-carryover", 1)  # question id, attempt index: the wrong-form Schedule D failure starts open

GREEN = (0.08, 0.50, 0.24)
RED = (0.72, 0.11, 0.11)


def e(text: object) -> str:
    return html.escape(str(text), quote=True)


def _url(*segments: str) -> str:
    """A relative URL with every path segment percent-encoded, so no name can add a path or break out of href."""
    return "/".join(quote(seg, safe="") for seg in segments)


UNSAFE = re.compile(r"[^A-Za-z0-9_-]")


def _safe(token: str, limit: int = 40) -> str:
    """A file-name piece of letters, digits, _ and - only. Input that ends up empty or too long becomes a short hash."""
    clean = UNSAFE.sub("", token)
    if not clean or len(clean) > limit:
        return "h" + hashlib.sha256(token.encode("utf-8")).hexdigest()[:10]
    return clean


def _and(items: list[str]) -> str:
    return items[0] if len(items) == 1 else f"{', '.join(items[:-1])} and {items[-1]}"


def _count(n: int, noun: str) -> str:
    return f"{n} {noun}" if n == 1 else f"{n} {noun}s"


def _unique(checks: tuple[Check, ...]) -> list[Check]:
    seen, out = set(), []
    for c in checks:
        key = (c.name, c.ok, c.detail)
        if key not in seen:
            seen.add(key)
            out.append(c)
    return out


def render_page(page: Page, marks: list[tuple[str, bool]], client: str) -> tuple[str, int, int] | None:
    """Render a cited page with each cited row outlined, green if its checks passed and red if not.

    Returns the image's file name in assets/ and its width and height in pixels, or None for a page
    that wasn't loaded from a file."""
    if page.path is None:
        return None
    lines = "-".join(f"{_safe(line)}{'ok' if ok else 'x'}" for line, ok in marks)
    name = f"{_safe(client)}-{_safe(Path(page.doc).stem)}-p{page.number}-{lines}.png"
    out = ASSETS / name
    if not out.resolve().is_relative_to(ASSETS.resolve()):
        raise ValueError(f"refusing to write {name!r} outside {ASSETS}")
    if out.exists():
        pix = pymupdf.Pixmap(str(out))
    else:
        ASSETS.mkdir(parents=True, exist_ok=True)
        with pymupdf.open(page.path) as pdf:
            pg = pdf[page.number - 1]
            for line, ok in marks:
                row = page.rows.get(line)
                if row is None:
                    continue
                color = GREEN if ok else RED
                rect = pymupdf.Rect(44, row.rect[1] - 4, 566, row.rect[3] + 4)
                pg.draw_rect(rect, color=color, fill=color, fill_opacity=0.12, width=1.4)
            bottom = max((w.y1 for w in page.words if w.y0 < page.height - 50), default=page.height) + 18
            pix = pg.get_pixmap(clip=pymupdf.Rect(36, 40, 576, bottom), dpi=110)
            pix.save(out)
    return name, pix.width, pix.height


def figures(result: Result, attempt: Attempt, verdict: Verdict) -> str:
    by_page = {(p.doc, p.number): p for p in result.pages}
    groups: dict[tuple[str, int], dict[str, bool]] = {}  # page -> line -> whether its checks passed
    for i, c in enumerate(attempt.citations):
        page = by_page.get((c.doc, c.page))
        if page is None:
            continue
        ok = all(ch.ok for ch in verdict.checks if ch.citation == i)
        lines = groups.setdefault((c.doc, c.page), {})
        lines[c.line] = lines.get(c.line, True) and ok  # a line cited twice gets one outline, red if either failed
    if not groups:
        return '<p class="nofig">No page to show: the model didn\u2019t cite one.</p>'
    out = []
    for (doc, number), lines in groups.items():
        page = by_page[(doc, number)]
        marks = list(lines.items())
        which = _and([f"line {line}" for line, _ in marks])
        about = (f"{e(doc)} p.{number}: {e(page.form_name)}, tax year {e(page.year or 'unreadable')}, "
                 f"{e(page.version_label)}. Cited {e(which)}.")
        shown = render_page(page, marks, result.question.client)
        if shown is None:
            out.append(f'<p class="nofig">{about} No image: this page wasn\u2019t loaded from a file.</p>')
            continue
        name, width, height = shown
        src = e(_url("assets", name))
        out.append(
            f'<figure><a class="fig-link" href="{src}" target="_blank" rel="noopener noreferrer" '
            f'title="Open full-size page image"><img src="{src}" alt="{e(doc)} page {number}, {e(which)} outlined" '
            f'loading="lazy" width="{width}" height="{height}"></a><figcaption>{about}</figcaption></figure>'
        )
    return "".join(out)


def attempt_item(n: int, result: Result, attempt: Attempt, verdict: Verdict,
                 returned: bool = False, open_: bool = False) -> str:
    """One attempt as a row that opens to its checks and pages. `returned` marks the attempt LineCheck answered with."""
    status = {"accept": "Passed", "reject": "Rejected", "abstain": "Abstained"}[verdict.status]
    right = result.right(attempt)
    truth = "right number" if right else ("wrong number" if attempt.answer is not None else "no number")
    cites = ", ".join(f"{c.doc} p.{c.page} l.{c.line}" for c in attempt.citations) or "no citation"
    checks = "".join(
        f'<li class="{"ok" if c.ok else "x"}"><span class="mark" aria-hidden="true">{"\u2713" if c.ok else "\u2717"}</span>'
        f'<span><b>{e(CHECK_TITLES.get(c.name, c.name))}.</b> {e(c.detail)}</span></li>'
        for c in _unique(verdict.checks)
    )
    return f"""
<li class="attempt {verdict.status}{' is-returned' if returned else ''}">
  <details{' open' if open_ else ''}>
    <summary class="rv">
      <span class="n">{n}</span>
      <span class="ans num">{e(format_amount(attempt.answer))}</span>
      <span class="chip {verdict.status}">{status}</span>
      <span class="truth {'right' if right else 'wrong'}">{truth}</span>
      <span class="why">{'<span class="ret">Returned</span> ' if returned else ''}{e(verdict.reason)}</span>
      <span class="chev" aria-hidden="true"></span>
    </summary>
    <div class="body">
      <p class="mode">Scripted to reproduce: <b>{e(attempt.mode)}</b>. Cites {e(cites)}.</p>
      <ul class="checklist">{checks}</ul>
      {figures(result, attempt, verdict)}
    </div>
  </details>
</li>"""


def question_card(result: Result) -> str:
    q = result.question
    outcome, answer, tries = result.decision
    if outcome == "routed":
        decision = f"No attempt passed in {tries} tries. Routed to a preparer instead of answering."
    else:
        decision = f"Answered {format_amount(answer)} on try {tries}" + (" (correct)." if outcome == "right" else " (WRONG).")
    docs = sorted({p.doc for p in result.pages})
    links = ", ".join(f'<a href="{e(_url("fixtures", "clients", q.client, d))}">{e(d)}</a>' for d in docs)
    items = "".join(
        attempt_item(i + 1, result, a, v, returned=(i == result.first_accepted), open_=((q.id, i) == OPEN_BY_DEFAULT))
        for i, (a, v) in enumerate(zip(result.attempts, result.verdicts))
    )
    return f"""
<article class="question" id="{e(q.id)}">
  <p class="qid rv">{e(q.id)}</p>
  <blockquote class="rv">{e(q.prompt)}</blockquote>
  <dl class="facts rv">
    <div><dt>Client folder</dt><dd>{links}</dd></div>
    <div><dt>Correct answer</dt><dd><span class="num">{e(format_amount(q.gold))}</span>. {e(q.explain)}</dd></div>
    <div><dt>LineCheck</dt><dd class="decision {outcome}">{e(decision)}</dd></div>
  </dl>
  <div class="q-tools"><button class="btn btn-small" type="button" data-toggle-all aria-expanded="false" hidden>Open all attempts</button></div>
  <ol class="attempts">{items}</ol>
</article>"""


def build() -> Path:
    css = (STATIC / "report.css").read_text(encoding="utf-8")
    script = (STATIC / "report.js").read_text(encoding="utf-8")
    results = run()
    s = summarize(results)
    cards = "".join(question_card(r) for r in results)
    n, k, total = s["questions"], s["k"], s["attempts"]
    if s["decided_wrong"] == 0:
        answered_label, answered = "Questions answered, all correctly", f"{s['decided_right']} of {n}"
    else:
        answered_label = "Questions answered"
        answered = f"{s['decided_right'] + s['decided_wrong']} of {n}, {s['decided_wrong']} of them wrong"
    other = s["rejected_right"] - s["rejected_right_ungrounded"]
    held_back_other = (f" Another {_count(other, 'attempt')} had the right number but failed a different check."
                       if other else "")
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0d1012">
<title>{e(TITLE)}</title>
<meta name="description" content="{e(DESCRIPTION)}">
<link rel="canonical" href="{PAGE_URL}">
<link rel="icon" href="{ICON}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Aashwat Singh">
<meta property="og:url" content="{PAGE_URL}">
<meta property="og:title" content="{e(TITLE)}">
<meta property="og:description" content="{e(DESCRIPTION)}">
<meta property="og:image" content="{PAGE_URL}{PREVIEW}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="LineCheck: every number an AI pulls from a tax return, checked against the page it cites.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="assets/fonts/newsreader-roman.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/newsreader-italic.woff2" as="font" type="font/woff2" crossorigin>
<style>
{css}</style>
</head>
<body>
<canvas class="water" aria-hidden="true"></canvas>
<a class="skip" href="#main">Skip to content</a>
<header class="bar" data-bar>
  <nav aria-label="Sections">
    <a class="wordmark" href="#top">LineCheck</a>
    <a class="nav-link" href="#why">Why</a>
    <a class="nav-link" href="#results" data-keep>Results</a>
    <a class="nav-link" href="#checks">Checks</a>
    <a class="nav-link" href="#attempts" data-keep>Attempts</a>
    <a class="nav-link" href="#limits">Limits</a>
    <a class="btn btn-small" href="{SOURCE}">Source <span class="arrow" aria-hidden="true">&#8599;</span></a>
  </nav>
</header>
<main id="main">
<div class="hero" id="top">
  <div class="hero-inner">
    <p class="byline">A prototype by Aashwat Singh, December 2026</p>
    <h1>LineCheck</h1>
    <p class="lede">When an AI pulls a number from a client's tax documents, LineCheck opens the page it cited and checks it:
    right form, right tax year, current version, right line, the same number, and arithmetic that holds. If any check fails,
    the number doesn't reach a preparer.</p>
    <div class="actions">
      <a class="btn btn-primary" href="#attempts">See every attempt <span class="arrow" aria-hidden="true">&#8594;</span></a>
      <a class="btn" href="{SOURCE}">Read the code <span class="arrow" aria-hidden="true">&#8599;</span></a>
    </div>
  </div>
</div>

<section id="why">
<h2 class="rv">Why</h2>
<p class="rv">Rivet's <a href="{TAXBENCH}">TaxBench</a> found that on data retrieval, the category closest to real accounting work,
the best model it tested is right 74.5% of the time on the first try and 22.9% of the time five tries in a row. The write-up
says how it goes wrong: models &ldquo;retrieve the wrong return, stop at the wrong form, or pull a nearby number that looks
right but isn&rsquo;t,&rdquo; or &ldquo;skip the retrieval step entirely.&rdquo; Every one of those leaves a trace on the page the
model used, or no page at all. Plain code can see it, and it gives the same answer every time.</p>
</section>

<section id="results">
<h2 class="rv">On the demo set</h2>
<p class="note rv"><b>Scripted, not live.</b> {n} questions about three invented clients, {k} attempts each. The first question is
TaxBench&rsquo;s published data-retrieval sample, word for word. Each attempt reproduces a failure mode TaxBench describes, so
these numbers show what the checks catch, not how any model performs.</p>
<div class="ledger rv">
  <div class="side bad"><h3>Model alone</h3><dl>
    <div><dt>Wrong numbers sent on</dt><dd>{s['raw_wrong']} of {total}</dd></div>
    <div><dt>Right on the first try (pass@1)</dt><dd>{s['raw_pass_at_1']} of {n}</dd></div>
    <div><dt>Right {k} times running (pass^{k})</dt><dd>{s['raw_pass_hat_k']} of {n}</dd></div>
  </dl></div>
  <div class="side good"><h3>Behind LineCheck</h3><dl>
    <div><dt>Wrong numbers sent on</dt><dd>{s['accepted_wrong']} of {total}</dd></div>
    <div><dt>{answered_label}</dt><dd>{answered}</dd></div>
    <div><dt>Routed to a preparer instead</dt><dd>{s['routed']} of {n}</dd></div>
  </dl></div>
</div>
<p class="rv">&ldquo;Behind LineCheck&rdquo; retries until an attempt passes every check, up to {k} tries, and routes the question to a
preparer if none does. The cost: {_count(s['rejected_right_ungrounded'], 'attempt')} had the right number but no source, and LineCheck held them back.{held_back_other}
That&rsquo;s the trade to make in tax. A number with no source can&rsquo;t be reviewed, and when it&rsquo;s right it looks just
like one that&rsquo;s wrong.</p>
</section>

<section id="checks">
<h2 class="rv">What it checks</h2>
<ol class="checks">
  <li class="rv"><span><b>Grounded.</b> The answer cites a document, page and line. No citation, no answer.</span></li>
  <li class="rv"><span><b>Form.</b> The cited page&rsquo;s header names the form the question needs. Read from the page, never the file name.</span></li>
  <li class="rv"><span><b>Tax year.</b> The header&rsquo;s tax year matches the question.</span></li>
  <li class="rv"><span><b>Current version.</b> The client&rsquo;s folder holds no amended or later copy of that form for that year, and no two copies tie for newest.</span></li>
  <li class="rv"><span><b>Line.</b> The cited line is one the question needs, and its printed label says so.</span></li>
  <li class="rv"><span><b>Value.</b> The amount on that row, found by its position on the page, is the number the model cited.</span></li>
  <li class="rv"><span><b>Complete.</b> Every line the answer needs is cited, each exactly once.</span></li>
  <li class="rv"><span><b>Adds up.</b> The answer follows from the cited values.</span></li>
  <li class="rv"><span><b>Recomputed.</b> Code re-derives the answer from the source lines. For carryovers that means running the IRS
  Capital Loss Carryover Worksheet on Schedule D and Form 1040, after checking that Schedule D adds up.</span></li>
</ol>
<p class="rv">Checks 2 to 6 work on the word boxes PyMuPDF returns for each page, the same stream a production pipeline would get
from a born-digital PDF or from OCR.</p>
</section>

<section id="attempts">
<h2 class="rv">Every attempt</h2>
<p class="rv">Open an attempt to see each check and the page it cited, with the cited rows outlined: green if they held up, red if not.</p>
{cards}
</section>

<section id="limits">
<h2 class="rv">What it doesn&rsquo;t do yet</h2>
<ul class="limits">
  <li class="rv">The fixtures are clean PDFs with one row per line. Scanned pages need OCR first, and labels that wrap onto a second line need rows merged.</li>
  <li class="rv">Versions are compared per form: an amended Schedule D replaces the original one. It doesn&rsquo;t yet read a 1040-X&rsquo;s columns to see which 1040 lines changed.</li>
  <li class="rv">Only three question types have an invariant: capital loss carryovers, AGI and taxable income. A new type needs its own, or runs without the last check.</li>
  <li class="rv">The attempts are scripted. Next: put live models behind the same interface and measure pass^5 with and without the checks on real questions.</li>
</ul>
</section>

<section id="run">
<h2 class="rv">Run it</h2>
<pre class="rv">cd linecheck
pip install -r requirements.txt
python fixtures/make_fixtures.py   # draw the synthetic returns
python -m linecheck                 # score every attempt and print the summary
python -m linecheck.report          # rebuild this page
python -m pytest -q</pre>
<p class="rv">Source: <a href="{SOURCE}">aashwatSingh.github.io/linecheck on GitHub</a></p>
</section>

<footer class="rv">Aashwat Singh &middot; Computer Science, UT Dallas &middot; <a href="https://github.com/aashwatSingh">github.com/aashwatSingh</a><br>
Every client, number and document here is synthetic. Not tax advice.</footer>
</main>
<script>
{script}</script>
</body>
</html>
"""
    out = ROOT / "index.html"
    out.write_text(page, encoding="utf-8")
    return out


if __name__ == "__main__":
    for old in ASSETS.glob("*.png"):
        old.unlink()
    print(build())
