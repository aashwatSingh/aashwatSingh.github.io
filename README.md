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

## Outreach (`/outreach/`)

Local recruiter discovery and precision cold outreach, built from the agent blueprint. An agent with web search finds
companies near you and the named recruiters or hiring managers there; the page and the agent hold every draft to the
same **6-point verification rubric** before you send anything, and the log keeps the Day 4 follow-ups and the 30-day
rule.

- **Workspace:** the blueprint's four files as forms: your profile and target area (`user_profile.md`), a proof bank of
  quantified results plus your full history (`resume_master.md`), your voice and real writing samples
  (`voice_and_style.md`), and the outreach log (`outreach_log.md`). Copy any of them as Markdown, or paste them in.
- **Targets:** each company with its contact, why now, the proof point that best answers their need, the email and the
  Day 4 follow-up. **Write a first draft** builds one with the 4-part framework (subject, hook with a local anchor,
  proof, one low-friction question), and the scorecard re-checks as you type. **Open in Mail** hands it to your own mail
  app; nothing is ever sent for you. Mark it sent and the follow-up comes due 4 days later (Monday, if that's a weekend).
- **The six checks** (`outreach/js/rubric.js`): every number, tool and employer must appear in your resume; a named
  person with a recruiting or hiring title, a personal address or LinkedIn profile (no `careers@`), a source link and a
  local city; first person, none of 72 banned phrases, your sign-off; 75–125 words in short paragraphs, a 3–6 word
  subject, a follow-up under 50 words; the company, the role or news and your proof point all named; and an ending of
  one short question. The full rules are in `outreach/agent/verification_rubric.md`.
- **Agent:** **Export for agent** downloads one Markdown bundle: the agent's instructions (`outreach/agent/`: system
  prompt, workflow and output format, rubric) and your four files. Paste it into Astra 6.2 or any agent with web search,
  or attach it to a Claude Code session on this repo and run
  `/recruiter-outreach Find 5 recruiters near me for <role>`. That skill (`.claude/skills/recruiter-outreach/`)
  searches, drafts in your voice, runs `node scripts/outreach.mjs check` and rewrites until every draft passes, drops
  anyone it can't verify, and never sends. Paste any agent's answer into **Check agent output** to verify it here
  (its own scorecard doesn't count) and add the drafts to your log.
- **Privacy:** your workspace, drafts and log live only in your browser (`localStorage`, key `outreach:v1`); the code
  stays generic. This repo is public, so the bundle is never committed: `outreach/workspace/` is ignored by git for
  local agent runs. Try it first with **⋯ → Load sample data** (a made-up student and companies).
- **Command line:** `node scripts/outreach.mjs check <bundle-or-folder> <drafts.md>` prints the scorecard for every
  target and exits 1 on any failure; `status`, `contacted` and `init` cover the rest.

Run its tests with `node --test outreach/tests/*.test.mjs`, and the browser test (Playwright) with
`node outreach/tests/browser-smoke.mjs`.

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
