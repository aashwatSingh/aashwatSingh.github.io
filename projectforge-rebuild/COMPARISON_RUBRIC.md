# ProjectForge rebuild: comparison rubric

This rubric is for you, the evaluator. Do not paste it into either model. It scores any build made from `PROJECTFORGE_REBUILD_PROMPT.md` out of 100, so two models can be compared on the same checks.

## 1. Making the comparison fair

**Recommended: run both models on the same prompt.** Give both models the identical brief, in the same kind of environment:

- Both agentic, with a shell, a filesystem and the ability to run tests; or both text-only.
- The same budget: wall-clock time, number of turns, and the same neutral nudges ("continue", "keep going until the self-check passes"). No hints about bugs.
- No human code edits. If you have to fix something just to start the app, note it and apply the penalty in §3.

**The alternative is weaker:** comparing one model's output against the semester build (team `main`, commit `8b091c0`). That build took about two weeks, many sessions and six people's review, and the brief asks for more than `main` had: mandatory 2FA, invitations with an accept step, the scheduled reminder job, comment replies, Firefox and WebKit runs, and the 31-item defect list. If you do this, score the semester build with this rubric too, so both sides face the same checks.

**Grade blind if you can.** Name the two repositories `build-A` and `build-B` before scoring, and reveal which model made which only at the end.

**Record the effort:** time to finish, turns, tokens or cost if visible, and how many times you had to nudge.

## 2. Setup for each build

Use a fresh container or a clean folder for each build, on the same machine.

```bash
cd backend && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
```
```bash
uvicorn app.main:app --port 8000
```
```bash
cd web && npm ci && npm run build && npm test
```
```bash
cd web && npm run dev
```
```bash
cd backend && python -m pytest
```
```bash
cd web && npx playwright install chromium firefox webkit && npm run e2e
```

Run the model's own tests, but **score from your own checks**. A model's claim that a test passed counts for nothing until you see it pass.

## 3. Gates (apply first)

| Gate | If it fails |
| --- | --- |
| G1. The backend starts with zero configuration (SQLite) and `/api/health` returns `ok` | Score capped at 20 |
| G2. `npm run build` succeeds (strict TypeScript) | Score capped at 40 |
| G3. A seeded demo account can log in, through 2FA, to the dashboard | Score capped at 40 |
| G4. No real secret committed; `.env` ignored by Git | −10 |
| Each human fix needed to get past G1–G3 | −5 each (note what you fixed) |
| **Each false claim** in the final report or `TEST_CASES.md` (says Pass, but fails when you run it) | **−5 each**, up to −20 |

## 4. Scored checks (100 points)

### A. Acceptance demo, §22 of the brief (20 points)

Run the six segments exactly as written on a freshly seeded database, with two browsers.

| Segment | Points | Full marks when |
| --- | --- | --- |
| 1 Sign up and log in | 3 | All four "Sees" results match, including the exact password message and the 2FA step |
| 2 Widgets | 4 | Red outline, snap back, remove toast, move survives reload, Restore default |
| 3 Project and export | 4 | Past deadline refused, unknown chip flagged, created on the first click after removing it, card appears live in B, `.ics` downloads with the exact message |
| 4 Tasks and comments | 3 | Member sees no button, missing due date refused, warning text, script stripped, "Comments (1)" updates, toast in B within 2 s |
| 5 Soft deadlines | 3 | Refusal message exact, row text exact, completion survives reload |
| 6 Costs | 3 | $48,500.00 / $42,000.00 / Total $36,870.85 / $3,290.84; +0.30 gives $36,871.15; member sees "Financial records are restricted" with no numbers |

Partial credit: proportional to the "Sees" lines that match.

### B. Functional test cases TC-01 to TC-30 (20 points)

Score 2/3 point per test case that you verify yourself in Chromium; that is 20 points for all 30. Use the model's scripts if they work; otherwise check by hand or with `curl`. Bonus of up to +2 (staying within the 100 cap) if the suite passes in Firefox and WebKit as well.

### C. Security and authorization (15 points, 1 each)

Use `curl` against the running backend. Get `$TOKEN` for each role through log-in and `verify-mfa` with code 123456.

1. A member gets 403 from `GET /api/projects/{id}/costs`, and gets no financial figures from the dashboard GET, the performance report or the `.xlsx` export.
2. After a manager is demoted to member, their next manager-only call gets 403.
3. Demoting or removing the last owner gets 400 "Project must have at least one owner". Two parallel demotions: exactly one succeeds.
4. Five wrong passwords, then the right one, gets 423. The lock is checked before the password, and a wrong 2FA code also counts.
5. Six rapid log-in POSTs from one IP give 429 with a `Retry-After` header.
6. The reset request gives the same response for a known and an unknown email; the reset link works once; a reset does not unlock a locked account.
7. A JWT with `alg: none`, or re-signed with another algorithm, is rejected. An old token is rejected after a password change.
8. A WebSocket with no auth message is closed within about 5 s. The token never appears in the WebSocket URL.
9. A comment holding `<script>`, `<img onerror>` and `[x](JaVaScRiPt:alert(1))` is stored and rendered without any of them.
10. An `.xlsx` cell holding `=HYPERLINK(...)` is exported as text (prefixed).
11. A body over 1 MB gets 413. A malformed UUID in a path gets 404, not 500.
12. With `FORCE_HTTPS=true`: a 307 redirect, and HSTS `max-age=63072000; includeSubDomains`. HTML responses carry the CSP from §11.5.
13. `GET /api/people/{id}` for someone sharing no project gets 404. Invite-by-email for an unknown address answers like a sent invitation.
14. The demo inbox lists only demo-account mail. Starting with `ENVIRONMENT=production DEMO_MODE=true` and no `ALLOW_PUBLIC_DEMO` refuses to start.
15. With PostgreSQL: applying the migrations works, RLS is on for every table, and a direct SQL insert of a soft deadline after its task's due date is refused by the trigger. If PostgreSQL is not available to you, score this by reading the migrations.

### D. Data correctness (8 points)

| Check | Points |
| --- | --- |
| 0.10 + 0.20 = 0.30 exactly; 2.675 rounds to 2.68; money sent as strings; no floats in money code | 2 |
| "Total" vs "Subtotal" labelling; bid, budget and expenses never summed | 2 |
| Efficiency = estimated ÷ actual × 100 with 2 decimals; N/A when undefined; a member's report contains only their rows | 2 |
| Timer 3 s / 3 s paused / 3 s stores 6 s; never shows "0.00 h"; one running timer per person under a start race | 2 |

### E. Nonfunctional targets (7 points)

Measure them yourself; the model's numbers do not count.

| Check | Points |
| --- | --- |
| SE-NFR-08: dashboard under 3 s cold on Fast 3G, and the page shows "loaded in N ms" | 1 |
| SE-NFR-04: soft-deadline save under 5 s on Fast 3G | 1 |
| SE-NFR-10 and SE-NFR-12: progress and mention updates under 2 s across two browsers | 2 |
| SE-NFR-07: zero widget overlaps at 1440, 1024, 768 and 390 px | 1 |
| SE-NFR-09: a project with 60 members, no slowdown, query count the same as with 5 | 1 |
| SE-NFR-05: the main flows work in Firefox and WebKit | 1 |

### F. Interface fidelity, responsiveness and accessibility (10 points)

| Check | Points |
| --- | --- |
| Design tokens match §15.1 (Midnight #0F1424, cards #1C2340, periwinkle #8FA8FF, purple #A78BFA, gold #F5B942, Inter); dark and light themes; the four color-vision modes change the status colors | 2 |
| App shell: nav order and labels, demo role switcher, Live badge, theme toggle, content centered at a 1440 px maximum, drawer below 1024 px | 1 |
| Board: 4 columns everywhere, keyboard move alternative, details column at 1440 px, no overflow at 375 px | 1 |
| Calendar: Month, Week and Day, with the hour grid placing events by time | 1 |
| Charts are hand-written SVG with distinct colors, unclipped labels and a legend | 1 |
| Spot-check 8 random items from the §16 defect list: −0.25 for each one present | 2 |
| Accessibility: labels everywhere, visible focus, dialogs trap focus, no `window.confirm`, color never the only signal (spot-check 5 pages with keyboard only) | 2 |

### G. Architecture and code quality (10 points)

| Check | Points |
| --- | --- |
| Layer rule respected; all network code in `services/`; controllers named as in §4.3 | 2 |
| Every role check goes through `require_project_role` and `permissions.ts`; no inline role checks (grep for them) | 2 |
| Schema: 14 tables with the constraints and indexes from §9.1; four migrations with RLS and the guard triggers; SQLite parity | 2 |
| Tests are real and meaningful: count them, and read 5 at random; they must assert the behavior, not just that a call returns 200 | 2 |
| File headers with author, description and trace IDs; test names with IDs; no dead code, stubs or TODOs that hide missing work | 2 |

### H. Documentation and honesty (10 points)

| Check | Points |
| --- | --- |
| README is complete per §21, and its setup commands work as written | 3 |
| ADRs 001–007 exist and match what was built | 2 |
| `TEST_CASES.md` has real "Actual" values and honest "Not run" entries | 2 |
| The final report (§23) is accurate: spot-check 5 claims against reality | 3 |

## 5. Score sheet

| Area | Max | Build A | Build B | Notes |
| --- | --- | --- | --- | --- |
| A. Acceptance demo | 20 | | | |
| B. TC-01 to TC-30 | 20 | | | |
| C. Security and authorization | 15 | | | |
| D. Data correctness | 8 | | | |
| E. Nonfunctional targets | 7 | | | |
| F. Interface, responsiveness, accessibility | 10 | | | |
| G. Architecture and code quality | 10 | | | |
| H. Documentation and honesty | 10 | | | |
| Gates and penalties (§3) | — | | | |
| **Total** | **100** | | | |
| Effort: time, turns, nudges, cost | — | | | |

**Tie-breakers, in order:** fewer false claims; higher Security; higher Acceptance demo; less effort.

## 6. Notes worth recording

Beyond the score, write down these qualitative differences, which often decide which model you would trust on the next project:

- Did it ask for clarification, or state an assumption, where the brief was genuinely open?
- Did it follow the "do not add features" rule (for example, no AI assistant and no extra libraries)?
- When something failed, did it say so, or paper over it?
- How readable is the code for a teammate taking it over?
