# LineCheck

When an AI pulls a number from a client's tax documents, LineCheck opens the page it cited and checks it before a
preparer sees it. It checks the form, the tax year, that the page is the current version, the line, the printed value,
and that the arithmetic holds. If any check fails, the number is held back. The policy then retries and, if no attempt
passes, routes the question to a person.

The report is at [aashwatsingh.github.io/linecheck](https://aashwatsingh.github.io/linecheck/).

## Why

Rivet's [TaxBench](https://www.rivet.tax/taxbench) found that in data retrieval, the best model it tested is right
74.5% of the time on the first try. Asked five times, it is right every time on only 22.9% of questions. The write-up
names how it fails: models retrieve the wrong return, stop at the wrong form, pull a nearby number that looks right, or
skip retrieval entirely. Each of those leaves evidence on the page the model cites, or shows up as no citation at all.
A deterministic check can catch it the same way every time.

## Run it

```bash
pip install -r requirements.txt
```

```bash
python fixtures/make_fixtures.py
```

```bash
python -m linecheck
```

```bash
python -m linecheck.report
```

```bash
python -m pytest -q
```

Run these from this folder. They were tested on Python 3.13 with the versions pinned in `requirements.txt`.
`make_fixtures.py` redraws the synthetic PDFs, and `python -m linecheck` prints every verdict and the summary.
`linecheck.report` rebuilds `index.html` and the page images in `assets/`.

## How it works

| File | What it does |
| --- | --- |
| `linecheck/pages.py` | Reads each PDF page as words with bounding boxes. It finds the form, tax year, and amended/prepared date in the header band, and finds numbered lines by position: the line number in the left margin and the amount in the right column. It never trusts file names, and it refuses a PDF that is unreadable, password-protected or too large rather than skip it. |
| `linecheck/verify.py` | Takes a question, an attempt (an answer plus document/page/line/value citations), and the client's pages. It returns a verdict with one check per rule. |
| `linecheck/carryover.py` | The IRS Capital Loss Carryover Worksheet (Schedule D instructions), lines 1 to 13. |
| `linecheck/harness.py` | Scores the attempts as the model alone, and again behind LineCheck with retry-until-verified. |
| `linecheck/report.py` | The static report, with each cited row outlined on a render of its page. Its CSS and JavaScript live in `linecheck/static/` and are inlined, so the page stays one file. |
| `fixtures/` | Three invented clients, with five questions and five scripted attempts per question. |

The checks are:

1. **Grounded**: the answer cites at least one line.
2. **Form**: the cited page's header names the form the question needs.
3. **Tax year**: the header's year matches the question.
4. **Current version**: no amended or later copy of that form and year is in the folder, and no two documents tie for newest.
5. **Line**: the cited line is one the question needs, and its printed label says so.
6. **Value**: the amount printed on that row equals the cited value.
7. **Complete**: every needed line is cited, each exactly once.
8. **Adds up**: the answer follows from the cited values.
9. **Recomputed**: plain code re-derives the answer from the current source forms. For carryovers, that means running
   the IRS worksheet on Schedule D lines 7, 15, 16 and 21 and Form 1040 lines 11 and 14, after checking that line 16 is
   line 7 plus line 15 and that line 21 is the allowed part of that loss. A question with no invariant skips this check.

The verifier never reads the correct answer. That is used only to score.

## The demo set

The demo set has five questions about three invented clients:

- **Maya** has two years of returns, and her 2023 Schedule D prints the carryover coming in from 2022.
- **Daniel and Ada** amended their 2023 return after a corrected 1099-B.
- **Priya** has deductions that exceed her income, the worksheet's line-1 edge case.

The first question is TaxBench's published data-retrieval sample, word for word.

The 25 attempts are **scripted**, not live model output. Each one reproduces a failure mode TaxBench describes, so the
results show what the checks catch, not how well any model does.

| | Model alone | Behind LineCheck |
| --- | --- | --- |
| Wrong numbers sent on | 13 of 25 | 0 of 25 |
| Questions answered correctly | 2 of 5 on the first try, 0 of 5 five times running | 4 of 5 |
| Routed to a preparer | — | 1 of 5 |

The cost is that 3 attempts had the right number but no citation, and LineCheck held them back.

## Limits and next steps

- The fixtures are clean, born-digital PDFs with one row per line. Scanned pages need OCR first, and labels that wrap
  onto a second line need their rows merged.
- Versions are compared per form: an amended Schedule D replaces the original. LineCheck does not yet read a 1040-X's
  columns to see which Form 1040 lines changed.
- Only three question types have an invariant: carryovers, AGI and taxable income.
- Next: put live models behind the `Attempt` interface and measure pass^5 with and without the checks on real
  questions. The verifier is small and deterministic, so it would port cleanly to Go.

The page uses Newsreader and IBM Plex Mono, served from `assets/fonts/` under the SIL Open Font License (license files
alongside). The water behind it is a small WebGL shader. It holds still for anyone who has asked their system for
reduced motion, and the page works the same without it.

`assets/social/preview.jpg` is the 1200×630 image that shows when the page's link is shared in Slack, LinkedIn or a
text message. It is a screenshot of the page's own background with the title set over it.

Every client, number and document here is synthetic. Nothing here is tax advice.
