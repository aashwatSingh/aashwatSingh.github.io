# aashwatsingh.github.io

## Comet HQ (`/hq/`)

A dashboard for school and the internship hunt. It syncs your UTD Canvas work (assignments, quizzes, exams,
grades and assignment-group weights) and ranks it together with your own to-dos, internship next steps and
today's DSA practice, so the top of the list is what to do next. An exam worth 20% of the grade two days out
outranks a 2% homework due tomorrow, and each row says why.

- **Canvas:** install the small **Comet HQ Sync** extension once (⋯ → Connect Canvas → Download the extension)
  and HQ re-syncs from Canvas by itself every time you open it, using your existing login, with no token.
  Without it, a **Sync to HQ** bookmark or a token mode through a small Cloudflare Worker (`hq/proxy/worker.js`)
  also work.
- **Tabs:** Today (priorities, tasks, the week ahead, interview countdown, Lock In's One Thing), School
  (grades and coursework by due date), Internships (pipeline board and stats), DSA (150 problems by pattern
  with spaced-repetition reviews, streak, heatmap and readiness).
- **Privacy:** data stays in your browser (`localStorage`, key `hq:v1`); the Canvas token is stored separately
  and never exported. Export and import from the **⋯** menu.

Setup, the scoring, the motion and the code: `hq/README.md`. Run its tests with `node --test hq/tests/*.test.mjs`, and the
browser test (Playwright, mock Canvas) with `node hq/tests/browser-smoke.mjs`.

## Lock In (`/lockin/`)

A daily standard you open every morning and close every night. It's built around one idea: watching and
planning are not the work, and one bad day shouldn't turn into a lost week.

- **Today:** a "Day N" counter, one message picked for your weak spots (the same one all day), your One Thing
  with a 2-minute first step, and your daily standard. Each commitment has a **full** and a **minimum**
  version; hit at least the minimum on all of them and the day is **kept**. Deep work is logged by the focus
  timer and internship reps by a counter. Kept days unlock "Your lesson" on Hamza Lessons.
- **About to slip?** opens a 20-second breathing pause, your *why* and your note from future you, then
  three swaps (10 minutes on your first step, one application, a walk without your phone).
- **Never miss twice:** one slip between kept days doesn't break the streak; two in a row do. Progress shows
  the streak, comebacks, a heatmap, this week's totals (including Hamza lessons watched vs days kept) and a
  proof file of every win.
- **Night review** (opens at 6 pm): one win, one lesson, tomorrow's One Thing. A day runs until 4 am.
- **Privacy:** your why, weak spots and history live only in your browser (`localStorage`, key `lockin:v1`).
  The code here stays generic. Use the **⋯** menu to export and import between devices.
- **Messages** live in `lockin/truths.js`; add your own. The maths lives in `lockin/logic.js`; run its tests
  with `node --test lockin/logic.test.mjs`.
- Add it to your phone's home screen (Share → Add to Home Screen); it has its own icon and opens full screen.
- **Daily emails:** two Claude scheduled tasks send them through your Gmail connector: **Lock In morning email**
  at 7:43 am Central (the weekday's focus, a message from `truths.js` and one challenge) and **Lock In night
  email** at 10:13 pm (the night-review nudge). Each run starts a fresh session that clones this repo, runs
  `node scripts/lockin_email.mjs morning` (or `night`) and sends exactly what it prints. The schedules are set in
  Central time, so daylight saving needs nothing, and each run checks Sent first so a retry never mails twice.
  Gmail has to be turned on in each task's connectors. They replaced a GitHub Actions schedule that GitHub
  started 3.5 to 6 hours late. **Actions → Lock In email → Run workflow** still sends one by hand through
  `scripts/send_email.py`, which needs two repository secrets (**Settings → Secrets and variables → Actions**):
  `LOCKIN_GMAIL_ADDRESS`, and `LOCKIN_GMAIL_APP_PASSWORD`, a
  [Google app password](https://myaccount.google.com/apppasswords) rather than your normal password (it mails
  that same address unless a `LOCKIN_EMAIL_TO` secret says otherwise). Run the tests with
  `node --test scripts/lockin_email.test.mjs` and `python -m unittest scripts/test_send_email.py`.

When Lock In is set up and today isn't kept yet, Hamza Lessons shows a banner: lessons are the reward, not the work.

## Hamza Lessons (`/hamza/`)

A tracker for every lesson on the [@Hamza97](https://www.youtube.com/@Hamza97) YouTube channel.
Every upload is a lesson: mark it watched, star it, rate it, set its topic, and write down your
key takeaways and notes. The **Journal** tab collects every takeaway you've written, grouped by
topic, and can copy them all out as Markdown.

- **Video list:** `hamza/data/videos.json`. The **Sync videos** GitHub Action
  (`.github/workflows/sync-videos.yml`) refreshes it every night at 06:17 UTC by running
  `scripts/fetch_videos.py`, which uses [yt-dlp](https://github.com/yt-dlp/yt-dlp) to read the
  channel's Videos, Shorts and Live tabs. No API key needed. To sync right away:
  **Actions → Sync videos → Run workflow**.
- **Your progress** is stored in your browser (`localStorage`). Use the **⋯** menu to export it
  to a JSON file and import it on another device. An import merges entries and keeps the most
  recently edited version of each lesson.
- **Topics** are guessed from titles using the keyword rules in `hamza/topics.js`. Override any
  video's topic from its lesson view.
- **Upload dates** are approximate for older videos because YouTube's channel listings only
  say things like "2 years ago". The order is still exact. Videos found by the nightly sync get
  day-accurate dates.

- **Insights tab:** streaks, a 26-week activity heatmap, per-topic progress, your rating spread and a
  finish-date projection from your last 4 weeks of pace. The maths lives in `hamza/insights.js`; run
  its tests with `node --test hamza/insights.test.mjs`. A standalone sample-data demo lives at
  `/hamza/demo/`; rebuild it with `node scripts/build_demo.mjs` after changing `insights.js`.

Run the sync tests locally with `python -m unittest scripts/test_fetch_videos.py`.

## Walkthru (`/walkthru/`)

A working prototype of Walkthru, the move-in and move-out inspection startup. Residents scan a QR code on the
door and film each room in the phone's browser (no app, no login); every photo is SHA-256 fingerprinted and the
record is sealed on submit. Staff review only what changed since the last record, and charges come from a rate
sheet, split among roommates, with the Texas deposit deadline. A demo property with five planted changes is
built in the browser so it can be tried without a real apartment. Data stays in the browser (IndexedDB).

Details, the demo tour and limits: `walkthru/README.md`. Design: `walkthru/docs/ARCHITECTURE.md`. Run its tests
with `node --test 'walkthru/tests/*.test.mjs'`.

## Resurvey (`/resurvey/`)

A prototype that checks every change between two pavement surveys against the work record before a paving plan
uses it. On Brookline and Beverly's public street layers it shows a new survey scoring on a different scale (53%
of Brookline's untouched streets "got better" as published, 28% once the old photos were scored again), flags
276 of Brookline's 1,078 segments, catches 116 of the 148 the town's reviewers adjusted by hand, and proposes
scores from the paving record that land within 2 points of the reviewers' 67 times out of 81.

Python, standard library only. Details, the checks and limits: `resurvey/README.md`. Run `python -m resurvey`
and the tests with `python -m pytest -q` inside `resurvey/`; rebuild the page with `python -m resurvey.report`.

## SHWAT ZPYTFXRE (`/shwat/`)

The official site of SHWAT ZPYTFXRE, an underground hip-hop artist from Dallas–Fort Worth, designed as an
encrypted digital archive that leads with the next album, 808 WATT (`/808-watt`, an encrypted teaser with
a playable 808). It has a WebGL hero, the discography as a corrupted file system with 30-second
previews, a visuals gallery, a profile, a press kit with downloadable logos and a ZIP, a contact form and a
hidden terminal (`override` corrupts the whole site for 45 seconds). Every fact comes from the official
release and video pages. Anything unverified is a labelled placeholder in development and hidden in
production.

Unlike the other folders, this is a Next.js app: GitHub Pages doesn't serve it. Deploy it on Vercel with
**Root Directory** `shwat`. Content, previews, the contact-form variables, the placeholder checklist and
deployment are covered in `shwat/README.md`. Run `npm install && npm run dev` in `shwat/`. Tests:
`npm test` (unit) and `npm run build && npm run test:e2e` (Playwright).
