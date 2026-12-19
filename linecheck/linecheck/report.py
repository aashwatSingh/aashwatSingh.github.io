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
        f'<li class="rv {"ok" if c.ok else "x"}"><span class="mark" aria-hidden="true">{"\u2713" if c.ok else "\u2717"}</span>'
        f'<span><b>{e(CHECK_TITLES.get(c.name, c.name))}.</b> {e(c.detail)}</span></li>'
        for c in _unique(verdict.checks)
    )
    return f"""
<li class="attempt {verdict.status}">
  <details>
    <summary class="rv">
      <span class="n">{n}</span>
      <span class="ans num">{e(format_amount(attempt.answer))}</span>
      <span class="chip {verdict.status}">{status}</span>
      <span class="truth {'right' if right else 'wrong'}">{truth}</span>
      <span class="why">{e(verdict.reason)}</span>
      <span class="chev" aria-hidden="true"></span>
    </summary>
    <div class="body">
      <p class="mode rv">Scripted to reproduce: <b>{e(attempt.mode)}</b>. Cites {e(cites)}.</p>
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


FONTS = """
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-roman.woff2") format("woff2");
  font-weight: 300 600; font-style: normal; font-display: swap; }
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-italic.woff2") format("woff2");
  font-weight: 300 600; font-style: italic; font-display: swap; }
@font-face { font-family: "Plex Mono"; src: url("assets/fonts/plex-mono-400.woff2") format("woff2");
  font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: "Plex Mono"; src: url("assets/fonts/plex-mono-500.woff2") format("woff2");
  font-weight: 500; font-style: normal; font-display: swap; }
"""

CSS = FONTS + """
:root {
  /* Matte black, tinted a touch toward the water. The canvas in SCRIPT paints the same base. */
  --bg: oklch(0.17 0.006 235);
  --surface: oklch(0.205 0.006 235 / 0.86);
  --surface-solid: oklch(0.205 0.006 235);
  --line: oklch(0.33 0.008 235);
  --line-soft: oklch(0.33 0.008 235 / 0.55);
  --ink: oklch(0.94 0.005 235);
  --ink-2: oklch(0.8 0.01 235);
  --muted: oklch(0.68 0.012 235);
  --water: oklch(0.86 0.075 200);
  --pass: oklch(0.83 0.12 165);
  --fail: oklch(0.76 0.13 28);
  --serif: "Newsreader", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  --mono: "Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);       /* ease-out-quint */
  --ease-expo: cubic-bezier(0.16, 1, 0.3, 1);   /* ease-out-expo */
  --z-water: 0; --z-content: 1; --z-bar: 10; --z-skip: 20;
  color-scheme: dark;
  interpolate-size: allow-keywords;
}
* { box-sizing: border-box; }
html { background: var(--bg); scroll-padding-top: 6rem; -webkit-text-size-adjust: 100%; }
body {
  margin: 0; color: var(--ink);
  font: 400 1.0625rem/1.62 var(--serif);
  background: radial-gradient(130% 60% at 50% -8%, oklch(0.26 0.03 205 / 0.5), transparent 62%) fixed, var(--bg);
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
::selection { background: oklch(0.86 0.075 200 / 0.28); color: var(--ink); }
canvas.water {
  position: fixed; inset: 0; width: 100%; height: 100%; display: block;
  z-index: var(--z-water); pointer-events: none; opacity: 0; transition: opacity 1.8s var(--ease);
}
canvas.water.is-live { opacity: 1; }
main { position: relative; z-index: var(--z-content); max-width: 54rem; margin: 0 auto; padding: 0 1.5rem 6rem; }
a { color: var(--water); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.22em;
  text-decoration-color: oklch(0.86 0.075 200 / 0.35); overflow-wrap: anywhere;
  transition: text-decoration-color 0.45s var(--ease), color 0.45s var(--ease); }
a:hover { text-decoration-color: currentColor; }
:focus-visible { outline: 2px solid var(--water); outline-offset: 3px; }
.num { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.skip { position: fixed; left: 1rem; top: -4rem; z-index: var(--z-skip); padding: 0.7rem 1rem; border-radius: 999px;
  background: var(--ink); color: var(--bg); text-decoration: none; }
.skip:focus { top: 1rem; }

/* The bar: fades out while you scroll down, back in when you scroll up. */
.bar { position: fixed; top: 1rem; left: 50%; translate: -50% 0; z-index: var(--z-bar); max-width: calc(100% - 1.5rem);
  transition: opacity 0.6s var(--ease), translate 0.6s var(--ease), filter 0.6s var(--ease), visibility 0s linear 0s; }
.bar.is-hidden { opacity: 0; translate: -50% -0.9rem; filter: blur(6px); visibility: hidden;
  transition: opacity 0.45s var(--ease), translate 0.45s var(--ease), filter 0.45s var(--ease), visibility 0s linear 0.45s; }
.bar nav { display: flex; align-items: center; gap: 0.15rem; padding: 0.35rem 0.35rem 0.35rem 1.15rem;
  border: 1px solid var(--line-soft); border-radius: 999px;
  background: oklch(0.17 0.006 235 / 0.72); -webkit-backdrop-filter: blur(16px) saturate(1.15); backdrop-filter: blur(16px) saturate(1.15); }
.wordmark { font: italic 500 1.12rem/1 var(--serif); letter-spacing: -0.01em; color: var(--ink); text-decoration: none; margin-right: 0.55rem; white-space: nowrap; }
.nav-link { position: relative; font: 400 0.97rem/1 var(--serif); color: var(--muted); text-decoration: none;
  padding: 0.62rem 0.8rem; border-radius: 999px; white-space: nowrap;
  transition: color 0.5s var(--ease), background-color 0.5s var(--ease); }
.nav-link::after { content: ""; position: absolute; left: 50%; bottom: 0.22rem; width: 4px; height: 4px; margin-left: -2px;
  border-radius: 50%; background: var(--water); opacity: 0; scale: 0.4; transition: opacity 0.5s var(--ease), scale 0.5s var(--ease); }
.nav-link:hover { color: var(--ink); background: oklch(0.94 0.005 235 / 0.06); }
.nav-link[aria-current="true"] { color: var(--ink); }
.nav-link[aria-current="true"]::after { opacity: 1; scale: 1; }
.bar .btn { margin-left: 0.35rem; }

/* Buttons: a soft light follows the pointer and the edge warms to the water colour. */
.btn { --sheen: oklch(0.86 0.075 200 / 0.3); position: relative; isolation: isolate; overflow: hidden;
  display: inline-flex; align-items: center; gap: 0.5em; padding: 0.82em 1.4em; border-radius: 999px;
  border: 1px solid var(--line); background: transparent; color: var(--ink);
  font: 500 1rem/1 var(--serif); letter-spacing: 0.005em; text-decoration: none; cursor: pointer; white-space: nowrap;
  transition: background-color 0.6s var(--ease), border-color 0.6s var(--ease), color 0.6s var(--ease), scale 0.5s var(--ease); }
.btn::before { content: ""; position: absolute; inset: -1px; z-index: -1; border-radius: inherit;
  background: radial-gradient(9rem circle at var(--mx, 50%) var(--my, 50%), var(--sheen), transparent 70%);
  opacity: 0; transition: opacity 0.7s var(--ease); }
.btn:hover { border-color: oklch(0.86 0.075 200 / 0.6); background-color: oklch(0.94 0.005 235 / 0.04); }
.btn:hover::before { opacity: 1; }
.btn:active { scale: 0.97; transition-duration: 0.15s; }
.btn .arrow { display: inline-block; transition: translate 0.6s var(--ease); }
.btn:hover .arrow { translate: 0.18em -0.12em; }
.btn-primary { --sheen: oklch(1 0 0 / 0.6); background: var(--ink); border-color: var(--ink); color: var(--bg); }
.btn-primary:hover { background-color: var(--water); border-color: var(--water); }
.btn-small { padding: 0.62em 1.05em; font-size: 0.93rem; }

/* Hero */
.hero { min-height: min(86svh, 50rem); display: grid; align-content: end; padding: 9rem 0 4.5rem; }
.byline { font-style: italic; color: var(--muted); font-size: 1.06rem; margin: 0 0 1.1rem; }
h1 { font: 300 clamp(3.5rem, 11vw, 6rem)/0.95 var(--serif); letter-spacing: -0.025em; margin: 0 0 1.8rem; text-wrap: balance; }
.lede { font-size: clamp(1.2rem, 2.2vw, 1.45rem); line-height: 1.5; color: var(--ink-2); max-width: 29em; margin: 0 0 2.4rem; text-wrap: pretty; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }

/* Sections */
section { padding: 4.75rem 0 1rem; }
section + section { border-top: 1px solid var(--line-soft); }
h2 { font: 400 clamp(1.9rem, 3.6vw, 2.6rem)/1.1 var(--serif); letter-spacing: -0.015em; margin: 0 0 1.3rem; text-wrap: balance; }
p { margin: 0 0 1.1rem; max-width: 68ch; text-wrap: pretty; }
.note { font-style: italic; color: var(--ink-2); }
.note b { font-style: normal; font-weight: 500; color: var(--ink); }

.ledger { display: grid; grid-template-columns: 1fr 1fr; margin: 2rem 0 2.2rem; border: 1px solid var(--line);
  border-radius: 14px; background: var(--surface); overflow: hidden; }
.ledger .side { padding: 1.45rem 1.6rem 1rem; }
.ledger .side + .side { border-left: 1px solid var(--line); }
.ledger h3 { font: italic 400 1.32rem/1.2 var(--serif); margin: 0 0 0.85rem; text-wrap: balance; }
.ledger dl { margin: 0; }
.ledger dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; padding: 0.72rem 0; border-top: 1px solid var(--line-soft); }
.ledger dt { color: var(--ink-2); }
.ledger dd { margin: 0; font: 500 1.05rem var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ledger .bad dd { color: var(--fail); }
.ledger .good dd { color: var(--pass); }

ol.checks { list-style: none; counter-reset: check; padding: 0; margin: 1.6rem 0 1.6rem; max-width: 68ch; }
ol.checks li { counter-increment: check; display: grid; grid-template-columns: 2.6rem 1fr; padding: 0.85rem 0; border-top: 1px solid var(--line-soft); }
ol.checks li::before { content: counter(check, decimal-leading-zero); font: 400 0.85rem/1.95 var(--mono); color: var(--water); }
ol.checks b, .limits b { font-weight: 500; }

/* Questions */
.question { margin: 2.5rem 0 3rem; padding: 2.1rem 2.1rem 0.9rem; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); }
.qid { font: 400 0.85rem/1 var(--mono); letter-spacing: 0.02em; color: var(--muted); margin: 0 0 1.15rem; }
blockquote { position: relative; margin: 0 0 1.7rem; max-width: 40em; font: italic 400 clamp(1.2rem, 2.2vw, 1.4rem)/1.45 var(--serif); text-wrap: pretty; }
blockquote::before { content: "\\201C"; position: absolute; left: -0.55em; top: -0.04em; color: var(--water); }
.facts { margin: 0 0 1rem; }
.facts div { display: grid; grid-template-columns: 9.5rem 1fr; gap: 1rem; padding: 0.72rem 0; border-top: 1px solid var(--line-soft); }
.facts dt { font-style: italic; color: var(--muted); }
.facts dd { margin: 0; color: var(--ink-2); }
.decision.right { color: var(--pass); }
.decision.routed { color: var(--ink); }
.decision.wrong { color: var(--fail); font-weight: 600; }
.q-tools { display: flex; justify-content: flex-end; margin: 0.4rem 0 0.9rem; }
.q-tools .btn[hidden] { display: none; }

ol.attempts { list-style: none; margin: 0 -1rem; padding: 0; }
.attempt { border-top: 1px solid var(--line-soft); }
summary { list-style: none; cursor: pointer; display: grid; grid-template-columns: 1.4rem 6.9rem 6.3rem 7.1rem minmax(0, 1fr) 1rem;
  gap: 0.9rem; align-items: center; padding: 0.95rem 1rem; border-radius: 10px; transition: background-color 0.55s var(--ease); }
summary::-webkit-details-marker { display: none; }
summary:hover { background: oklch(0.94 0.005 235 / 0.045); }
summary:focus-visible { outline-offset: -2px; }
.n { font: 400 0.85rem var(--mono); color: var(--muted); }
.ans { font: 500 1rem var(--mono); text-align: right; color: var(--ink-2); transition: color 0.55s var(--ease); }
summary:hover .ans, details[open] .ans { color: var(--ink); }
.chip { justify-self: start; font: 500 0.8rem/1 var(--mono); letter-spacing: 0.02em; padding: 0.48em 0.85em; border-radius: 999px; }
.chip.accept { color: var(--pass); background: oklch(0.83 0.12 165 / 0.12); }
.chip.reject { color: var(--fail); background: oklch(0.76 0.13 28 / 0.12); }
.chip.abstain { color: var(--ink-2); background: oklch(0.94 0.005 235 / 0.08); }
.truth { font-style: italic; font-size: 0.97rem; }
.truth.right { color: var(--pass); }
.truth.wrong { color: var(--muted); }
.why { color: var(--muted); font-size: 0.97rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color 0.55s var(--ease); }
summary:hover .why { color: var(--ink-2); }
details[open] .why { white-space: normal; color: var(--ink-2); }
.chev { justify-self: end; width: 0.55rem; height: 0.55rem; border-right: 1.5px solid var(--muted); border-bottom: 1.5px solid var(--muted);
  rotate: 45deg; translate: 0 -0.15rem; transition: rotate 0.6s var(--ease), translate 0.6s var(--ease), border-color 0.55s var(--ease); }
summary:hover .chev { border-color: var(--water); }
details[open] .chev { rotate: 225deg; translate: 0 0.15rem; }
.body { padding: 0.3rem 1rem 1.9rem 3.3rem; }
.mode { font-size: 0.97rem; color: var(--ink-2); }
.mode b { font-weight: 500; color: var(--ink); }
.checklist { list-style: none; padding: 0; margin: 0 0 1.3rem; font-size: 0.97rem; }
.checklist li { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr); gap: 0.35rem; padding: 0.3rem 0; }
.checklist .ok { color: var(--muted); }
.checklist .x { color: var(--ink); }
.checklist .ok .mark { color: var(--pass); }
.checklist .x .mark { color: var(--fail); }
.checklist b { font-weight: 500; color: var(--ink-2); }
.checklist .x b { color: var(--ink); }
figure { margin: 1.3rem 0 0.6rem; }
figure img { display: block; width: 100%; max-width: 40rem; height: auto; border-radius: 10px; border: 1px solid var(--line); background: #fff; }
figcaption { font-size: 0.92rem; font-style: italic; color: var(--muted); margin-top: 0.65rem; max-width: 40rem; }
.nofig { font-style: italic; color: var(--muted); }

.limits { padding-left: 1.15rem; max-width: 68ch; }
.limits li { margin: 0.55rem 0; padding-left: 0.3rem; }
.limits li::marker { color: var(--water); }
pre { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 1.15rem 1.35rem; overflow-x: auto;
  font: 0.9rem/1.75 var(--mono); color: var(--ink-2); }
footer { margin-top: 5rem; padding-top: 1.5rem; border-top: 1px solid var(--line-soft); font-style: italic; color: var(--muted); font-size: 0.97rem; }

/* Opening an attempt: the panel unfolds and fades in; closing reverses it. */
@supports selector(::details-content) {
  details::details-content { block-size: 0; opacity: 0; overflow-y: clip;
    transition: block-size 0.6s var(--ease), opacity 0.5s var(--ease), content-visibility 0.6s allow-discrete; }
  details[open]::details-content { block-size: auto; opacity: 1; }
}
@supports not selector(::details-content) {
  details[open] > .body { animation: unfold 0.6s var(--ease) both; }
}
@keyframes unfold { from { opacity: 0; translate: 0 -0.5rem; } to { opacity: 1; translate: 0 0; } }

/* Scrolling: each piece fades in as it arrives and out as it leaves, in both directions. */
@keyframes hero-in { from { opacity: 0; translate: 0 1.5rem; filter: blur(10px); } to { opacity: 1; translate: 0 0; filter: blur(0); } }
@keyframes rv {
  entry 0% { opacity: 0; translate: 0 1.6rem; filter: blur(5px); animation-timing-function: var(--ease); }
  entry 100% { opacity: 1; translate: 0 0; filter: blur(0); }
  exit 0% { opacity: 1; translate: 0 0; filter: blur(0); animation-timing-function: cubic-bezier(0.5, 0, 0.75, 0); }
  exit 100% { opacity: 0; translate: 0 -0.9rem; filter: blur(4px); }
}
@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
  .hero-inner { animation: hero-in 1.6s var(--ease-expo) 0.1s both; }
  @supports (animation-timeline: view()) {
    .rv { animation: rv linear both; animation-timeline: view(); animation-range: entry 0% exit 100%; }
  }
  .io-reveal .rv { transition: opacity 0.8s var(--ease), translate 0.8s var(--ease), filter 0.8s var(--ease); }
  .io-reveal .rv.is-out { opacity: 0; translate: 0 1.4rem; filter: blur(5px); }
  .io-reveal .rv.is-out.is-above { translate: 0 -0.9rem; }
}
@media (prefers-reduced-motion: reduce) {
  .bar.is-hidden { translate: -50% 0; filter: none; }
  .btn:active { scale: 1; }
  .btn:hover .arrow { translate: 0 0; }
  .chev { transition: border-color 0.3s linear; }
  details::details-content { transition: opacity 0.3s linear, content-visibility 0.3s allow-discrete; }
  details[open] > .body { animation: none; }
}

@media print {
  canvas.water, .bar, .skip, .q-tools { display: none; }
  details::details-content { block-size: auto; opacity: 1; }
}

@media (max-width: 720px) {
  main { padding: 0 1.1rem 5rem; }
  .bar { top: 0.65rem; }
  .bar nav { padding-left: 0.95rem; }
  .nav-link:not([data-keep]) { display: none; }
  .nav-link { padding: 0.6rem 0.65rem; }
  .hero { min-height: 80svh; padding: 7.5rem 0 3.5rem; }
  .actions .btn { flex: 1 1 auto; justify-content: center; }
  section { padding-top: 3.75rem; }
  .ledger { grid-template-columns: 1fr; }
  .ledger .side + .side { border-left: 0; border-top: 1px solid var(--line); }
  .ledger .side { padding: 1.2rem 1.2rem 0.8rem; }
  .question { padding: 1.5rem 1.15rem 0.6rem; border-radius: 14px; }
  blockquote::before { left: -0.45em; }
  .facts div { grid-template-columns: 1fr; gap: 0.15rem; }
  ol.attempts { margin: 0 -0.55rem; }
  summary { grid-template-columns: 1.1rem 5.9rem minmax(0, 1fr) 1rem; grid-template-areas: "n ans chip chev" ". why why why";
    row-gap: 0.3rem; column-gap: 0.7rem; padding: 0.85rem 0.55rem; }
  .n { grid-area: n; } .ans { grid-area: ans; } .chip { grid-area: chip; } .chev { grid-area: chev; } .why { grid-area: why; }
  .truth { display: none; }
  .body { padding: 0.2rem 0.55rem 1.5rem; }
}
"""

SCRIPT = r"""
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Buttons: the light follows the pointer.
  document.addEventListener('pointermove', (ev) => {
    const btn = ev.target instanceof Element && ev.target.closest('.btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    btn.style.setProperty('--my', (ev.clientY - r.top) + 'px');
  }, { passive: true });

  // The bar fades out while scrolling down and back in while scrolling up.
  const bar = document.querySelector('[data-bar]');
  let lastY = window.scrollY, queued = false;
  const onScroll = () => {
    queued = false;
    const y = window.scrollY, dy = y - lastY;
    if (y < 160 || dy < -8) bar.classList.remove('is-hidden');
    else if (dy > 8 && !bar.contains(document.activeElement)) bar.classList.add('is-hidden');
    if (Math.abs(dy) > 8 || y < 160) lastY = y;
  };
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));

  // The bar marks the section in view.
  const links = new Map([...bar.querySelectorAll('a.nav-link')].map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      links.forEach((a, id) => (id === en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  // Each question can open or close all of its attempts at once.
  for (const btn of document.querySelectorAll('[data-toggle-all]')) {
    const all = [...btn.closest('.question').querySelectorAll('details')];
    const sync = () => {
      const open = all.every((d) => d.open);
      btn.textContent = open ? 'Close all attempts' : 'Open all attempts';
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => { const open = !all.every((d) => d.open); all.forEach((d) => { d.open = open; }); sync(); });
    all.forEach((d) => d.addEventListener('toggle', sync));
    btn.hidden = false;
    sync();
  }

  // Where CSS scroll timelines are missing, fade pieces in and out with an observer instead.
  // Pieces start visible; only ones already off screen are faded, so nothing waits on this to appear.
  if (!(window.CSS && CSS.supports('animation-timeline: view()')) && 'IntersectionObserver' in window) {
    root.classList.add('io-reveal');
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        en.target.classList.toggle('is-out', !en.isIntersecting);
        en.target.classList.toggle('is-above', !en.isIntersecting && en.boundingClientRect.top < 0);
      }
    }, { rootMargin: '-3% 0px -3% 0px' });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
  }

  // The water: dim caustic light on matte black, drawn at half resolution.
  const canvas = document.querySelector('canvas.water');
  const gl = canvas && canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) { if (canvas) canvas.remove(); return; }
  const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const FRAG = `
    precision highp float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_scroll;
    uniform vec4 u_rip[4];
    vec2 hash2(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return fract(sin(p) * 43758.5453);
    }
    // Distance to the nearest cell edge of moving Worley cells: zero along the bright caustic lines.
    float edge(vec2 p, float t) {
      vec2 i = floor(p), f = fract(p);
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y));
          vec2 o = 0.5 + 0.42 * sin(t + 6.2831853 * hash2(i + g));
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
        }
      }
      return sqrt(d2) - sqrt(d1);
    }
    // Slow currents bend the cells so the lines curve like light through moving water.
    vec2 warp(vec2 p, float t, float a) {
      p += a * vec2(sin(p.y * 1.9 + t * 0.31), cos(p.x * 1.7 - t * 0.27));
      p += a * 0.5 * vec2(sin(p.y * 3.3 - t * 0.23 + 1.7), cos(p.x * 3.1 + t * 0.29 + 0.4));
      return p;
    }
    void main() {
      vec2 frag = gl_FragCoord.xy;
      float t = u_time;
      vec2 disp = vec2(0.0);
      float ring = 0.0;
      for (int k = 0; k < 4; k++) {
        vec4 r = u_rip[k];
        float age = t - r.z;
        if (r.w > 0.0 && age > 0.0 && age < 4.0) {
          vec2 v = (frag - r.xy) / u_res.y;
          float dist = length(v);
          float front = age * 0.32;
          float env = exp(-abs(dist - front) * 12.0) * exp(-age * 0.9) * r.w;
          float w = sin((dist - front) * 60.0);
          disp += v / max(dist, 0.001) * w * env * 0.05;
          ring += env * (0.55 + 0.45 * w);
        }
      }
      vec2 p = warp(frag / u_res.y * 4.2 - vec2(0.0, u_scroll) + disp * 4.2, t, 0.3);
      float a = edge(p, t * 0.5);
      float b = edge(warp(p * 1.35 + vec2(2.3, 7.1), t * 1.2, 0.18), t * 0.65);
      float la = smoothstep(0.13, 0.0, a), lb = smoothstep(0.1, 0.0, b);
      // Two layers of lines, brightest where they cross: the glints of a pool floor.
      float c = pow(la * 0.55 + lb * 0.35 + la * lb * 1.3, 1.35) * 1.15;
      vec2 s = frag / u_res;
      float light = smoothstep(1.25, 0.05, length((s - vec2(0.5, 1.08)) * vec2(0.9, 1.25)));
      float breathe = 0.85 + 0.15 * sin(t * 0.25);
      vec3 col = vec3(0.051, 0.063, 0.071);
      col += vec3(0.56, 0.8, 0.84) * c * 0.08 * mix(0.35, 1.0, light) * breathe;
      col += vec3(0.62, 0.82, 0.86) * 0.022 * light;
      col += vec3(0.6, 0.85, 0.9) * ring * 0.06;
      col += (fract(sin(dot(frag, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.01;
      gl_FragColor = vec4(col, 1.0);
    }`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uScroll = gl.getUniformLocation(prog, 'u_scroll');
  const uRip = gl.getUniformLocation(prog, 'u_rip');

  const SCALE = 0.5, STILL = 14, RIPPLES = 4;
  const rip = new Float32Array(RIPPLES * 4);
  const t0 = performance.now();
  let raf = 0, last = 0, next = 0;
  const size = () => {
    const k = Math.min(window.devicePixelRatio || 1, 1.5) * SCALE;  // soft light needs few pixels; spare the battery
    const w = Math.max(1, Math.round(window.innerWidth * k)), h = Math.max(1, Math.round(window.innerHeight * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const draw = (t) => {
    size();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uScroll, window.scrollY / Math.max(window.innerHeight, 1) * 1.2);  // drifts at about a third of the page speed
    gl.uniform4fv(uRip, rip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 31) return;  // about 30 frames a second is plenty for water this slow
    last = now;
    draw((now - t0) / 1000);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (reduce.matches) draw(STILL);
    else raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });
  if (reduce.addEventListener) reduce.addEventListener('change', start);
  window.addEventListener('resize', () => { if (reduce.matches) draw(STILL); }, { passive: true });
  // A click sends a ripple through the water; a button or row sends a stronger one.
  window.addEventListener('pointerdown', (ev) => {
    if (reduce.matches) return;
    const k = canvas.width / window.innerWidth;
    const strong = ev.target instanceof Element && ev.target.closest('.btn, summary, .nav-link');
    rip.set([ev.clientX * k, (window.innerHeight - ev.clientY) * k, (performance.now() - t0) / 1000, strong ? 1 : 0.6], (next++ % RIPPLES) * 4);
  }, { passive: true });
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); cancelAnimationFrame(raf); canvas.remove(); });
  start();
  requestAnimationFrame(() => canvas.classList.add('is-live'));
})();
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
<style>{CSS}</style>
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
    <p class="byline rv">A prototype by Aashwat Singh, December 2026</p>
    <h1 class="rv">LineCheck</h1>
    <p class="lede rv">When an AI pulls a number from a client's tax documents, LineCheck opens the page it cited and checks it:
    right form, right tax year, current version, right line, the same number, and arithmetic that holds. If any check fails,
    the number doesn't reach a preparer.</p>
    <div class="actions rv">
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
    <div><dt>Questions answered, all correctly</dt><dd>{s['decided_right']} of {n}</dd></div>
    <div><dt>Routed to a preparer instead</dt><dd>{s['routed']} of {n}</dd></div>
  </dl></div>
</div>
<p class="rv">&ldquo;Behind LineCheck&rdquo; retries until an attempt passes every check, up to {k} tries, and routes the question to a
preparer if none does. The cost: {s['rejected_right']} attempts had the right number but no source, and LineCheck held them back.
That&rsquo;s the trade to make in tax. A number with no source can&rsquo;t be reviewed, and when it&rsquo;s right it looks just
like one that&rsquo;s wrong.</p>
</section>

<section id="checks">
<h2 class="rv">What it checks</h2>
<ol class="checks">
  <li class="rv"><span><b>Grounded.</b> The answer cites a document, page and line. No citation, no answer.</span></li>
  <li class="rv"><span><b>Form.</b> The cited page&rsquo;s header names the form the question needs. Read from the page, never the file name.</span></li>
  <li class="rv"><span><b>Tax year.</b> The header&rsquo;s tax year matches the question.</span></li>
  <li class="rv"><span><b>Current version.</b> The client&rsquo;s folder holds no amended or later copy of that form for that year.</span></li>
  <li class="rv"><span><b>Line.</b> The cited line is one the question needs, and its printed label says so.</span></li>
  <li class="rv"><span><b>Value.</b> The amount on that row, found by its position on the page, is the number the model cited.</span></li>
  <li class="rv"><span><b>Complete.</b> Every line the answer needs is cited.</span></li>
  <li class="rv"><span><b>Adds up.</b> The answer follows from the cited values.</span></li>
  <li class="rv"><span><b>Recomputed.</b> Code re-derives the answer from the source lines. For carryovers that means running the IRS
  Capital Loss Carryover Worksheet on Schedule D and Form 1040.</span></li>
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
<pre class="rv">pip install pymupdf pytest
cd linecheck
python fixtures/make_fixtures.py   # draw the synthetic returns
python -m linecheck                 # score every attempt and print the summary
python -m linecheck.report          # rebuild this page
python -m pytest -q</pre>
<p class="rv">Source: <a href="{SOURCE}">aashwatSingh.github.io/linecheck on GitHub</a></p>
</section>

<footer class="rv">Aashwat Singh &middot; Computer Science, UT Dallas &middot; <a href="https://github.com/aashwatSingh">github.com/aashwatSingh</a><br>
Every client, number and document here is synthetic. Not tax advice.</footer>
</main>
<script>{SCRIPT}</script>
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
