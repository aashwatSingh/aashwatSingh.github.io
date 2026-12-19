"""Build index.html: the results, every attempt with its checks, and the cited pages with the rows marked.

Run: python -m linecheck.report
"""

from __future__ import annotations

import html
from pathlib import Path

import pymupdf

from .harness import ROOT, Result, run, summarize
from .pages import Page, format_amount
from .verify import Attempt, Check, Verdict

ASSETS = ROOT / "assets"
SOURCE = "https://github.com/aashwatSingh/aashwatSingh.github.io/tree/HEAD/linecheck"
TAXBENCH = "https://www.rivet.tax/taxbench"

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

GREEN = (0.08, 0.50, 0.24)
RED = (0.72, 0.11, 0.11)


def e(text: object) -> str:
    return html.escape(str(text), quote=True)


def _unique(checks: tuple[Check, ...]) -> list[Check]:
    seen, out = set(), []
    for c in checks:
        key = (c.name, c.ok, c.detail)
        if key not in seen:
            seen.add(key)
            out.append(c)
    return out


def render_page(page: Page, marks: list[tuple[str, bool]], client: str) -> str:
    """Render a cited page with each cited row outlined, green if its checks passed and red if not."""
    lines = "-".join(f"{line}{'ok' if ok else 'x'}" for line, ok in marks)
    name = f"{client}-{Path(page.doc).stem}-p{page.number}-{lines}.png"
    out = ASSETS / name
    if not out.exists():
        ASSETS.mkdir(exist_ok=True)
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
    return f"assets/{name}"


def figures(result: Result, attempt: Attempt, verdict: Verdict) -> str:
    by_page = {(p.doc, p.number): p for p in result.pages}
    groups: dict[tuple[str, int], list[tuple[str, bool]]] = {}
    for i, c in enumerate(attempt.citations):
        page = by_page.get((c.doc, c.page))
        if page is None:
            continue
        ok = all(ch.ok for ch in verdict.checks if ch.citation == i)
        groups.setdefault((c.doc, c.page), []).append((c.line, ok))
    if not groups:
        return '<p class="nofig">No page to show: the model didn\u2019t cite one.</p>'
    out = []
    for (doc, number), marks in groups.items():
        page = by_page[(doc, number)]
        src = render_page(page, marks, result.question.client)
        which = " and ".join(f"line {line}" for line, _ in marks)
        out.append(
            f'<figure><img src="{e(src)}" alt="{e(doc)} page {number}, {e(which)} outlined" loading="lazy" width="825">'
            f"<figcaption>{e(doc)} p.{number}: {e(page.form_name)}, tax year {e(page.year)}, "
            f"{e(page.version_label)}. Cited {e(which)}.</figcaption></figure>"
        )
    return "".join(out)


def attempt_item(n: int, result: Result, attempt: Attempt, verdict: Verdict) -> str:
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
<li class="attempt {verdict.status}">
  <details>
    <summary>
      <span class="n">{n}</span>
      <span class="ans num">{e(format_amount(attempt.answer))}</span>
      <span class="chip {verdict.status}">{status}</span>
      <span class="truth {'right' if right else 'wrong'}">{truth}</span>
      <span class="why">{e(verdict.reason)}</span>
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
    links = ", ".join(f'<a href="fixtures/clients/{e(q.client)}/{e(d)}">{e(d)}</a>' for d in docs)
    items = "".join(attempt_item(i + 1, result, a, v) for i, (a, v) in enumerate(zip(result.attempts, result.verdicts)))
    return f"""
<article class="question" id="{e(q.id)}">
  <p class="qid">{e(q.id)}</p>
  <blockquote>{e(q.prompt)}</blockquote>
  <dl class="facts">
    <div><dt>Client folder</dt><dd>{links}</dd></div>
    <div><dt>Correct answer</dt><dd><span class="num">{e(format_amount(q.gold))}</span>. {e(q.explain)}</dd></div>
    <div><dt>LineCheck</dt><dd class="decision {outcome}">{e(decision)}</dd></div>
  </dl>
  <ol class="attempts">{items}</ol>
</article>"""


CSS = """
:root { --bg:#f7f5f2; --ink:#1d1b18; --muted:#6b655c; --line:#e4dfd7; --card:#fff; --accent:#c2410c;
  --ok:#15803d; --ok-soft:#e8f4ec; --x:#b91c1c; --x-soft:#fbeaea; --gray:#57534e; --gray-soft:#eeebe6;
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg:#141312; --ink:#efebe5; --muted:#a39c91; --line:#36322e; --card:#1d1c1a;
  --accent:#f97316; --ok:#4ade80; --ok-soft:#15291c; --x:#f87171; --x-soft:#3a1717; --gray:#d6d3d1; --gray-soft:#2a2826; } }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
main { max-width: 860px; margin: 0 auto; padding: 56px 20px 80px; }
a { color: var(--accent); overflow-wrap: anywhere; }
h1 { font-size: 44px; line-height: 1.1; letter-spacing: -0.02em; margin: 6px 0 14px; }
h2 { font-size: 24px; letter-spacing: -0.01em; margin: 56px 0 12px; }
h3 { font-size: 15px; margin: 0 0 10px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
.eyebrow, .qid { font: 600 12px/1 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin: 0; }
.lede { font-size: 19px; max-width: 46em; margin: 0; }
.num { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.note { color: var(--muted); font-size: 15px; border-left: 3px solid var(--line); padding-left: 12px; }
.compare { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0; }
.compare > div { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px 20px; }
.compare dl { margin: 0; }
.compare dl div { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-top: 1px solid var(--line); }
.compare dl div:first-child { border-top: 0; }
.compare dt { color: var(--muted); font-size: 15px; }
.compare dd { margin: 0; font: 600 17px var(--mono); white-space: nowrap; }
.compare .good dd { color: var(--ok); } .compare .bad dd { color: var(--x); }
ol.checks { padding-left: 22px; } ol.checks li { margin: 6px 0; }
.question { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 22px 22px 10px; margin: 18px 0 26px; }
blockquote { margin: 10px 0 14px; padding: 0; font-size: 17px; }
.facts { margin: 0 0 14px; } .facts div { display: grid; grid-template-columns: 130px 1fr; gap: 12px; padding: 6px 0; border-top: 1px solid var(--line); }
.facts dt { color: var(--muted); font-size: 14px; } .facts dd { margin: 0; font-size: 15px; }
.decision.right { color: var(--ok); font-weight: 600; } .decision.routed { color: var(--gray); font-weight: 600; } .decision.wrong { color: var(--x); font-weight: 700; }
ol.attempts { list-style: none; padding: 0; margin: 0 0 8px; }
.attempt { border-top: 1px solid var(--line); }
summary { list-style: none; cursor: pointer; display: grid; grid-template-columns: 22px 96px 86px 104px 1fr; gap: 10px; align-items: baseline; padding: 10px 2px; }
summary::-webkit-details-marker { display: none; }
summary:hover .why { color: var(--ink); }
summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 6px; }
.n { color: var(--muted); font: 13px var(--mono); }
.ans { font-weight: 600; text-align: right; }
.chip { font: 600 12px/1 system-ui; padding: 5px 8px; border-radius: 999px; text-align: center; }
.chip.accept { background: var(--ok-soft); color: var(--ok); } .chip.reject { background: var(--x-soft); color: var(--x); }
.chip.abstain { background: var(--gray-soft); color: var(--gray); }
.truth { font-size: 13px; } .truth.right { color: var(--ok); } .truth.wrong { color: var(--muted); }
.why { color: var(--muted); font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
details[open] .why { white-space: normal; }
.body { padding: 0 0 16px 32px; }
.mode { font-size: 14px; color: var(--muted); margin: 0 0 8px; }
.checklist { list-style: none; padding: 0; margin: 0 0 12px; font-size: 14px; }
.checklist li { display: grid; grid-template-columns: 18px 1fr; gap: 6px; padding: 3px 0; }
.checklist .ok .mark { color: var(--ok); } .checklist .x .mark { color: var(--x); } .checklist .x { color: var(--ink); }
.checklist .ok { color: var(--muted); }
figure { margin: 10px 0 6px; } figure img { width: 100%; max-width: 640px; height: auto; border: 1px solid var(--line); border-radius: 8px; background: #fff; display: block; }
figcaption { font-size: 13px; color: var(--muted); margin-top: 6px; }
.nofig { font-size: 14px; color: var(--muted); font-style: italic; }
pre { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; overflow-x: auto; font: 13.5px/1.55 var(--mono); }
footer { margin-top: 64px; padding-top: 18px; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
@media (max-width: 680px) {
  h1 { font-size: 34px; } .compare { grid-template-columns: 1fr; }
  summary { grid-template-columns: 18px 86px 1fr; } .truth, .why { grid-column: 2 / -1; } .truth { display: none; }
  .facts div { grid-template-columns: 1fr; gap: 2px; } .body { padding-left: 0; }
}
"""


def build() -> Path:
    results = run()
    s = summarize(results)
    cards = "".join(question_card(r) for r in results)
    n, k, total = s["questions"], s["k"], s["attempts"]
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LineCheck: make an AI's tax numbers show their source</title>
<meta name="description" content="A verifier that checks every number an AI pulls from a tax return against the page it cites, before a preparer sees it.">
<style>{CSS}</style>
</head>
<body>
<main>
<p class="eyebrow">Prototype · December 2026 · Aashwat Singh</p>
<h1>LineCheck</h1>
<p class="lede">When an AI pulls a number from a client's tax documents, LineCheck opens the page it cited and checks it:
right form, right tax year, current version, right line, the same number, and arithmetic that holds. If any check fails,
the number doesn't reach a preparer.</p>

<h2>Why</h2>
<p>Rivet's <a href="{TAXBENCH}">TaxBench</a> found that on data retrieval, the category closest to real accounting work,
the best model it tested is right 74.5% of the time on the first try and 22.9% of the time five tries in a row. The write-up
says how it goes wrong: models &ldquo;retrieve the wrong return, stop at the wrong form, or pull a nearby number that looks
right but isn&rsquo;t,&rdquo; or &ldquo;skip the retrieval step entirely.&rdquo; Every one of those leaves a trace on the page the
model used, or no page at all. Plain code can see it, and it gives the same answer every time.</p>

<h2>On the demo set</h2>
<p class="note">{n} questions about three invented clients, {k} attempts each. The first question is TaxBench&rsquo;s published
data-retrieval sample, word for word. The attempts are scripted, not live model output: each one reproduces a failure mode
TaxBench describes, so these numbers show what the checks catch, not how any model performs.</p>
<div class="compare">
  <div class="bad"><h3>Model alone</h3><dl>
    <div><dt>Wrong numbers sent on</dt><dd>{s['raw_wrong']} of {total}</dd></div>
    <div><dt>Right on the first try (pass@1)</dt><dd>{s['raw_pass_at_1']} of {n}</dd></div>
    <div><dt>Right {k} times running (pass^{k})</dt><dd>{s['raw_pass_hat_k']} of {n}</dd></div>
  </dl></div>
  <div class="good"><h3>Behind LineCheck</h3><dl>
    <div><dt>Wrong numbers sent on</dt><dd>{s['accepted_wrong']} of {total}</dd></div>
    <div><dt>Questions answered, all correctly</dt><dd>{s['decided_right']} of {n}</dd></div>
    <div><dt>Routed to a preparer instead</dt><dd>{s['routed']} of {n}</dd></div>
  </dl></div>
</div>
<p>&ldquo;Behind LineCheck&rdquo; retries until an attempt passes every check, up to {k} tries, and routes the question to a
preparer if none does. The cost: {s['rejected_right']} attempts had the right number but no source, and LineCheck held them back.
That&rsquo;s the trade to make in tax. A number with no source can&rsquo;t be reviewed, and when it&rsquo;s right it looks just
like one that&rsquo;s wrong.</p>

<h2>What it checks</h2>
<ol class="checks">
  <li><b>Grounded.</b> The answer cites a document, page and line. No citation, no answer.</li>
  <li><b>Form.</b> The cited page&rsquo;s header names the form the question needs. Read from the page, never the file name.</li>
  <li><b>Tax year.</b> The header&rsquo;s tax year matches the question.</li>
  <li><b>Current version.</b> The client&rsquo;s folder holds no amended or later copy of that form for that year.</li>
  <li><b>Line.</b> The cited line is one the question needs, and its printed label says so.</li>
  <li><b>Value.</b> The amount on that row, found by its position on the page, is the number the model cited.</li>
  <li><b>Complete.</b> Every line the answer needs is cited.</li>
  <li><b>Adds up.</b> The answer follows from the cited values.</li>
  <li><b>Recomputed.</b> Code re-derives the answer from the source lines. For carryovers that means running the IRS
  Capital Loss Carryover Worksheet on Schedule D and Form 1040.</li>
</ol>
<p>Checks 2 to 6 work on the word boxes PyMuPDF returns for each page, the same stream a production pipeline would get
from a born-digital PDF or from OCR.</p>

<h2>Every attempt</h2>
<p>Open an attempt to see each check and the page it cited, with the cited rows outlined: green if they held up, red if not.</p>
{cards}

<h2>What it doesn&rsquo;t do yet</h2>
<ul>
  <li>The fixtures are clean PDFs with one row per line. Scanned pages need OCR first, and labels that wrap onto a second line need rows merged.</li>
  <li>Versions are compared per form: an amended Schedule D replaces the original one. It doesn&rsquo;t yet read a 1040-X&rsquo;s columns to see which 1040 lines changed.</li>
  <li>Only three question types have an invariant: capital loss carryovers, AGI and taxable income. A new type needs its own, or runs without the last check.</li>
  <li>The attempts are scripted. Next: put live models behind the same interface and measure pass^5 with and without the checks on real questions.</li>
</ul>

<h2>Run it</h2>
<pre>pip install pymupdf pytest
cd linecheck
python fixtures/make_fixtures.py   # draw the synthetic returns
python -m linecheck                 # score every attempt and print the summary
python -m linecheck.report          # rebuild this page
python -m pytest -q</pre>
<p>Source: <a href="{SOURCE}">aashwatSingh.github.io/linecheck on GitHub</a></p>

<footer>Aashwat Singh · Computer Science, UT Dallas · <a href="https://github.com/aashwatSingh">github.com/aashwatSingh</a><br>
Every client, number and document here is synthetic. Not tax advice.</footer>
</main>
</body>
</html>
"""
    out = ROOT / "index.html"
    out.write_text(page)
    return out


if __name__ == "__main__":
    for old in ASSETS.glob("*.png"):
        old.unlink()
    print(build())
