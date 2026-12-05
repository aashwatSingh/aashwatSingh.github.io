# Exceptionless: open-source contribution → outreach plan

## 1. The company

**Exceptionless** (exceptionless.com) is an open-source error and log monitoring platform, a smaller,
self-hostable alternative to Sentry. It was founded by **Eric J. Smith**, who lists Dallas, TX on his GitHub and
also founded **CodeSmith Tools**. The main repo, `exceptionless/Exceptionless`, has about 2.4k stars and is
very active: commits landed the same day as this research (Dec 5, 2026). The stack is a .NET API, Elasticsearch
and a Svelte 5 + TypeScript frontend.

Why this one: it's a DFW company whose product code is fully public, so you can ship a real fix instead of
guessing at their problems. The founders review pull requests themselves.

**Be realistic:** Exceptionless is a very small team. Built In lists 1 employee, and the core maintainers are
Eric Smith and Blake Niemyjski (VP at CodeSmith Tools, based in Wisconsin). There's no "hiring team" and no
posted internship. The goal is a **merged PR plus a direct conversation with a founder**. That can turn
into an internship, a reference, or an intro to other DFW engineering leaders. Even if it doesn't, a merged
PR in a 2.4k-star production codebase is a strong résumé line for every other application.

Other DFW companies I checked: Voicegain (Dallas, speech-to-text AI; its public repo is mostly docs, no
issues to fix), Bestow (Dallas insurtech; its public repos are stale), Veryable (Dallas; its only public repo
is an interview assessment) and Torchlight (PHP, low activity). Exceptionless had by far the best
open problems to work on.

## 2. The problem: issue #1297

> **UI: Show date in event grid if time period is older than 30 minutes**, opened by Blake Niemyjski (maintainer), Mar 2023, still open.
> https://github.com/exceptionless/Exceptionless/issues/1297

When you're debugging, you usually have a timestamp from a log or a customer report. The Events grid only
says "3 hours ago" or "2 days ago", so finding the right event means hovering over every row or opening dozens
of tabs. Blake's own words: "Time Ago … doesn't really scale when you have to reason across days (think 1am) or DST."

(My first pick was #2678, a stacking-settings bug. Checking the code showed it had already been fixed in
PR #2756 and the issue just wasn't closed. Always check `git log` before you start on an issue.)

## 3. The fix (already built and tested)

Files: `outreach/exceptionless/fix-1297-event-grid-dates.patch` (3 files, about 190 lines).

- **New `event-date-cell.svelte`** in `src/Exceptionless.Web/ClientApp/src/lib/features/events/components/table/`
  - Events younger than 30 minutes keep the live relative time (`5 minutes ago`) from the existing `TimeAgo` component.
  - Older events show `Aug 10, 1:02:03 AM`, adding the year only when it isn't the current year. Seconds are
    included so events a few seconds apart can be told apart.
  - Hovering shows the full timestamp with the time zone. The `<time datetime=…>` attribute keeps it machine-readable.
  - A recent row runs a 30-second clock **only while it's inside the window**, so it flips to the date on its
    own when it ages out. Old rows run no timer, which matters for a grid with hundreds of rows.
  - Future dates (client clock skew) and invalid dates are handled.
- **`options.svelte.ts`**: the Date column now renders `EventDateCell` instead of `TimeAgo`.
- **`event-date-cell.svelte.test.ts`**: 11 Vitest tests that follow the repo's Arrange / Act / Assert rule from `AGENTS.md`.

Results: 285/285 tests pass in the events and formatter suites, `svelte-check` reports 0 errors, and ESLint
and Prettier are clean. I confirmed the clock test fails if the timer is broken, so the test catches that bug.

**Before you submit, make sure you can explain every line.** They will ask in an interview. Key ideas:
Svelte 5 runes (`$state`, `$derived`, `$effect` with a cleanup function), why the timer only runs for
recent rows, why `toLocaleString(undefined, …)` uses the viewer's locale, and the boundary choice (`age < 30 min`
is relative, exactly 30 minutes is absolute).

## 4. Submitting the PR (about 15 minutes)

1. On GitHub, **fork** `exceptionless/Exceptionless` to your account.
2. Clone your fork, then create a branch and apply the patch (Node 22 is what I tested with).

```bash
git clone https://github.com/aashwatSingh/Exceptionless.git && cd Exceptionless
```

```bash
git checkout -b fix/1297-event-grid-dates
```

```bash
git apply /path/to/fix-1297-event-grid-dates.patch
```

3. Run the checks yourself so you've seen them pass:

```bash
cd src/Exceptionless.Web/ClientApp && npm ci && npx vitest run src/lib/features/events && npm run check
```

4. Optional but strong: run the app (`README.md` → Aspire setup) and take a **before/after screenshot**
   of the Events grid. Screenshots get PRs reviewed faster and look great in the email.
5. Commit, push, and open the PR against `main`. Use `PR_DESCRIPTION.md` as the title and body.
   It follows their template.
6. Leave a short comment on issue #1297 linking the PR.
7. Ask questions in their Discord (linked in CONTRIBUTING.md) if review stalls. Respond to review feedback
   within a day. That responsiveness is what founders remember.

## 5. Outreach (after the PR is open, ideally after the first review)

- **Email:** team@exceptionless.io. Their CONTRIBUTING.md points contributors to this address. Draft: `EMAIL.md`.
- **LinkedIn:** a connection note to Eric J. Smith (founder, Dallas). Draft: `EMAIL.md`.
- Attach your résumé, `Aashwat_Singh_SWE_Resume` (the PDF in Appwing / your Google Doc).
- Follow up once, 7 to 10 days later, ideally when the PR is merged ("it's merged, thanks for the review").

## 6. Reusing this

The same PR is your best talking point for other DFW startups: "I found a three-year-old bug in a Dallas
company's open-source product and shipped the fix." Put it on your résumé under Projects or Open Source once
it's merged, and link it from your GitHub profile.

Next issues if you want a second contribution: #1286 (after deleting a stack, return to the dashboard
you came from; help wanted), #361 (a "Test webhook" button; help wanted) and #2702 (the Free plan can connect
Slack, but notifications never send).
