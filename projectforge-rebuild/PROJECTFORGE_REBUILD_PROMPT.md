# ProjectForge: complete rebuild brief

You are rebuilding **ProjectForge** from an empty repository. ProjectForge is a full-stack project-management web app that a six-person university software-engineering team (CS 3354, Team 3 "eLeet Coderz") designed and shipped over one semester. This brief records the finished product: every requirement, rule, contract, error message, design token and test the team settled on, plus the defects found in review that you must not repeat.

Build the whole product as described. Do not add features the brief does not name, and do not leave out any that it does.

---

## 0. How to work

### 0.1 Order of authority

When two parts of this brief seem to conflict, the earlier item in this list wins:

1. Security and authorization rules (§8, §11).
2. Requirement and use-case rules (§5–§7).
3. Exact contracts: schema, API, messages, numbers (§9, §10, §12–§14).
4. Interface details (§15–§16).

Where the brief says nothing, choose the simplest behavior consistent with it. Record each such choice in the "Open decisions" table in `README.md` (§21).

### 0.2 Honesty rules

- Never report a test, measurement or check as passing unless you actually ran it and saw it pass. If you cannot run code, write "not run" for it.
- Never write placeholder code that claims to work: no `TODO: implement`, no stub returning fake success, no mocked provider presented as real. If an external integration cannot be finished without credentials, it must fail with the exact "not set up" message in §14 and must never report success.
- Never put a real secret in the repository. `.env` files are ignored by Git; only `backend/.env.example` with empty or placeholder values is committed.

### 0.3 Delivery

- **If you can create files and run commands:** build the repository, install dependencies, and run every test suite and build in §20. Fix failures until they pass, then fill in `docs/testing/TEST_CASES.md` with the real results.
- **If you can only answer in text:** output the complete repository as a series of files. Put each file's full path on its own line before a fenced code block holding the whole file. Follow the phase order in §0.4. Do not abbreviate a file ("…rest unchanged") or skip one. Finish with the exact commands that run the app and every test suite.
- End with the final report described in §23.

### 0.4 Build phases

Finish and check each phase before starting the next.

1. **Scaffold:** repository layout (§4), toolchain pins (§3), configuration (§18), database layer with PostgreSQL and SQLite parity (§9), and `/api/health`.
2. **Accounts and security:** sign-up, log-in, mandatory 2FA, lockout and unlock, reset, rate limits, sessions, security middleware (§11), plus their tests.
3. **Permissions and projects:** RBAC helpers (§8), projects, members, invitations, cards, progress (UC-12, UC-13, UC-19, UC-20).
4. **Tasks and collaboration:** lists, tasks, board, comments, mentions, notifications, the reminder job, the realtime hub (UC-18, UC-21, UC-22, §12).
5. **Soft deadlines** (UC-05 to UC-07).
6. **Costs, hours, timer and reports** (UC-01 to UC-04, §13).
7. **Dashboard widgets** (UC-16, UC-17).
8. **Calendar and exports** (UC-14, UC-15, §14).
9. **Web app polish:** design system, responsive layouts, accessibility, the defect list (§15, §16).
10. **Seed data, Docker deploy, docs, tests, measurements, acceptance demo** (§17–§22).

---

## 1. Product

ProjectForge helps a team plan and run projects in one place: tasks, deadlines, people, progress, hours and costs.

- **Audiences:** businesses first, student groups second, individuals third.
- **Project types:** `work`, `school`, `personal` (SE-FR-13).
- **Roles in each project:** `owner`, `manager`, `member` (§8).
- **Main screens:** Landing, Sign up, Log in (with 2FA), Reset password, Dashboard, Projects, Project details, Tasks (board), Task details, Charts (performance), Cost, Time tracking, People, Calendar, Notifications, Settings.

## 2. Requirement areas and owners

Each area has an owner. Put the owner's name in the header of every file in that area (§4.3). Shared core files list every contributing owner.

| Owner | Area | Requirements | Use cases |
| --- | --- | --- | --- |
| Jon Sorey | Budgets, costs, hours, reporting | SE-FR-01–05, SE-NFR-01–02 | UC-01–04 |
| Preethi Seereddy | Soft deadlines | SE-FR-06–10, SE-NFR-03–04 | UC-05–07 |
| Tyler Gaines | Accounts, security, preferences, themes | SE-FR-11–15, SE-NFR-05–06 | UC-08–11 |
| Saaqib Shaik | Projects, cards, progress, calendar, exports | SE-FR-16–20, SE-NFR-09–10 | UC-12–15 |
| Myoram Langwang | Dashboard widgets | SE-FR-21–25, SE-NFR-07–08 | UC-16–17 |
| Aashwat Singh | Tasks, members, roles, comments, notifications | SE-FR-26–30, SE-NFR-11–12 | UC-18–22 |

## 3. Technology (pinned)

Use exactly this stack. Do not add any other runtime dependency. Charts, drag-and-drop, the Markdown renderer, date handling, toasts and dialogs are written by hand.

**Backend** (`backend/requirements.txt`), Python 3.13:

```text
fastapi==0.115.*
uvicorn[standard]>=0.30
sqlalchemy==2.0.*
pydantic==2.*
email-validator>=2.1
python-dotenv>=1.0
passlib[bcrypt]==1.7.4
bcrypt==4.0.1          # passlib 1.7.4 only works with bcrypt 4.0.x
PyJWT==2.*
pyotp>=2.9
nh3>=0.2.17
openpyxl>=3.1
psycopg[binary]>=3.1   # PostgreSQL / Supabase driver
httpx>=0.27            # OAuth and calendar calls; also used by tests
pytest>=8
```

**Web** (`web/package.json`), Node.js 22 LTS with npm and a committed `package-lock.json`:

- Dependencies: `react ^18.3.1`, `react-dom ^18.3.1`, `react-router-dom ^6.28.0`.
- Dev dependencies: `typescript ~5.6.3` (strict mode), `vite ^5.4.11`, `@vitejs/plugin-react ^4.3.4`, `tailwindcss ^3.4.15`, `postcss ^8.4.49`, `autoprefixer ^10.4.20`, `vitest ^2.1.8`, `playwright 1.63.0`, `@types/react`, `@types/react-dom`.
- Scripts:

```json
{
  "dev": "vite",
  "build": "tsc --noEmit -p tsconfig.json && vite build",
  "preview": "vite preview",
  "typecheck": "tsc --noEmit -p tsconfig.json",
  "test": "vitest run",
  "e2e": "node e2e/run-functional.cjs",
  "e2e:nfr": "node e2e/nfr/timings.cjs",
  "e2e:nfr-ui": "node e2e/nfr/ui-checks.cjs"
}
```

- `browserslist`: `last 2 Chrome versions`, `last 2 Edge versions`, `last 2 Firefox versions`, `Firefox ESR`, `last 2 Safari versions`, `Safari >= 16.4`, `iOS >= 16.4`.
- The Vite dev server runs on port 5173 and forwards `/api` and `/ws` (WebSocket) to `http://127.0.0.1:8000`. The web app reads only one optional variable, `VITE_API_URL`.

**Database:** PostgreSQL 16 (hosted on Supabase in production) is the source of truth. A local SQLite file is the zero-setup fallback for demos and tests.

**Deploy:** one Docker image (Node 22 build stage, `python:3.13-slim` runtime) on a Raspberry Pi 5, reached through a Cloudflare Tunnel (§19).

## 4. Repository layout and conventions

### 4.1 Layout

```text
/
├── README.md                 # the single shared brief (§21)
├── AGENTS.md, CLAUDE.md      # each says only: read README.md first; no rules here
├── LICENSE, .gitignore, .dockerignore, Dockerfile, docker-compose.yml
├── deploy/pi/update.sh
├── backend/
│   ├── requirements.txt, pytest.ini, .env.example
│   ├── seed.py               # optional test accounts (§17.4)
│   ├── app/
│   │   ├── main.py           # app factory, middleware, error handlers, /api/health, /ws, SPA fallback
│   │   ├── seed.py           # demo data (§17)
│   │   ├── core/             # config, database, security, permissions, realtime, sanitizer,
│   │   │                     # calendar_providers, reminders
│   │   ├── models/entities.py
│   │   ├── schemas/dto.py
│   │   └── routers/          # auth, settings, projects, exports, dashboard, tasks, members,
│   │                         # people, collaboration, soft_deadlines, costs, time_tracking, reports
│   └── tests/                # test_all_requirements, test_security_audit, test_supabase_rls,
│                             # test_calendar_providers, test_invitations_reminders
├── supabase/
│   ├── migrations/0001_initial_schema.sql
│   ├── migrations/0002_security_hardening.sql
│   ├── migrations/0003_stage_labor.sql
│   ├── migrations/0004_project_invitations.sql
│   └── seed.sql
├── web/
│   ├── index.html, vite.config.ts, tsconfig.json, tailwind.config.js, postcss.config.js
│   ├── src/main.tsx, src/index.css
│   ├── src/app/              # App.tsx (routes), AppShell.tsx, ThemeProvider.tsx
│   ├── src/pages/            # one file per page (§15.4)
│   ├── src/features/         # one folder per area (§4.2)
│   ├── src/services/         # apiClient.ts, realtimeClient.ts: the ONLY network code
│   ├── src/shared/           # types.ts, permissions.ts, format.ts, useSave.ts, ui.tsx
│   ├── src/components/       # Select.tsx, Checkbox.tsx, ConfirmDialog.tsx, Toasts.tsx
│   └── e2e/                  # lib.cjs, run-functional.cjs, tc-*.cjs, nfr/timings.cjs, nfr/ui-checks.cjs
└── docs/
    ├── decisions/001…007-*.md
    ├── architecture/README.md
    └── testing/TEST_CASES.md
```

### 4.2 Feature folders (web)

```text
web/src/features/
├── auth/            # Tyler   sign-up, log-in, 2FA, lockout/unlock, reset
├── settings/        # Tyler   profile, avatar, theme, color vision, project-type default
├── projects/        # Saaqib  details, status, cards, progress
├── export/          # Saaqib  calendar (.ics, Google, Outlook) and spreadsheet (.xlsx, Sheets)
├── calendar/        # Saaqib  Month / Week / Day views, hour grid, overlap layout, event chips
├── dashboard/       # Myoram  widgets, layout, overlap check, restore default
├── tasks/           # Aashwat tasks, lists, tags, ordering, assignment
├── members/         # Aashwat invitations, membership, roles, person overview
├── collaboration/   # Aashwat comments, replies, mentions, notifications, safe Markdown
├── soft-deadlines/  # Preethi create, edit, remove, priority, completion
├── costs/           # Jon     bids, budgets, stage costs, expenses, labor breakdown
├── time-tracking/   # Jon     task timer and hour records
└── reports/         # Jon     statistics and efficiency charts
```

### 4.3 Conventions

- **Layers.** Web: pages use features, features use services, services call the API. The browser never talks to the database. Features never import pages. Backend: routers use `core/`, `schemas/` and `models/`, and every read or write checks the caller's current project role first.
- **Controllers.** The sequence diagrams name controllers. Implement each as a plain TypeScript module named `<name>Controller.ts` inside its feature: `authController`, `projectController`, `exportController`, `dashboardController`, `taskController`, `memberController`, `commentController`, `softDeadlineController`, `costController`, `timeController`, `reportController`, `settingsController`. Each exposes the operations named in the diagrams, for example `createProject(form)`, `exportToCalendar(project, target)`, `moveWidget(id, x, y)` and `postComment(body)`. There is no top-level `controllers/` folder.
- **Pure rules.** Put rules such as widget overlap, `canAssignTasks`, stage-cost totals, soft-deadline date checks and password rules in `model.ts` or `validation.ts` with no network calls, and unit-test them. The backend enforces the same rules; the web copy only gives fast feedback.
- **File headers.** Every source file starts with a comment giving its author(s), a plain-English description of what it does, and the `SE-FR` / `SE-NFR` / `UC` IDs it implements. Python files use a module docstring with `@author`, `@description` and `@traces`.
- **Test names** include IDs, for example `"UC-05: rejects a soft deadline after the final due date (SE-FR-06)"`.
- **Migrations.** Number them. Enable RLS in the same migration that creates a table. Keep `models/entities.py`, `schemas/dto.py` and `web/src/shared/types.ts` in step with the schema and API.
- **One role check per layer** (§8). Never write an inline role check in a router or feature.

---

## 5. Functional requirements

### Budgets, costs and reporting (Jon)

| ID | Required behavior |
| --- | --- |
| SE-FR-01 | Record project bids, budgets and stage costs, and calculate the total project cost. |
| SE-FR-02 | Record expenses with a category, description, amount and date. |
| SE-FR-03 | Provide searchable, sortable and filterable cost tables. |
| SE-FR-04 | Track estimated, assigned and actual hours as distinct quantities. |
| SE-FR-05 | Display project statistics and efficiency charts using only data the viewer may see. |

### Soft deadlines (Preethi)

| ID | Required behavior |
| --- | --- |
| SE-FR-06 | Create a soft deadline for a selected task before its final due date. |
| SE-FR-07 | Display a task's soft deadlines. |
| SE-FR-08 | Edit or remove existing soft deadlines. |
| SE-FR-09 | Set and display a soft deadline's priority: high, medium or low. |
| SE-FR-10 | Mark soft deadlines as completed. |

### Accounts and preferences (Tyler)

| ID | Required behavior |
| --- | --- |
| SE-FR-11 | Log in with multi-factor authentication. Account creation, rate limiting, lockout and password reset follow UC-08 to UC-11. |
| SE-FR-12 | Provide user profiles with usernames, display names and avatars. |
| SE-FR-13 | Support school, personal and work projects (each project has a type; each user has a default type used when creating projects). |
| SE-FR-14 | Switch between light and dark themes. |
| SE-FR-15 | Provide selectable color-blindness settings. |

### Projects and sharing (Saaqib)

| ID | Required behavior |
| --- | --- |
| SE-FR-16 | Maintain project details and membership: name, owner, status, deadline, members. |
| SE-FR-17 | Customize, reorder and color-code project cards, and keep the customization for future sessions (per user). |
| SE-FR-18 | Display overall project completion and per-feature (per task list) completion. |
| SE-FR-19 | Export project deadlines to iCal (`.ics`), Google Calendar and Outlook. One-way, outbound only. |
| SE-FR-20 | Export permitted project data to Excel (`.xlsx`) and Google Sheets. |

### Dashboard widgets (Myoram)

| ID | Required behavior |
| --- | --- |
| SE-FR-21 | Display customizable dashboard widgets containing only information the user may access. |
| SE-FR-22 | Add widgets to and remove widgets from the dashboard. |
| SE-FR-23 | Temporarily hide widgets. |
| SE-FR-24 | Rearrange widgets by drag and drop. |
| SE-FR-25 | Restore the default dashboard configuration. |

### Tasks and collaboration (Aashwat)

| ID | Required behavior |
| --- | --- |
| SE-FR-26 | Create, edit, assign and track completion of tasks. |
| SE-FR-27 | Organize personal and team tasks with lists, tags and ordering. |
| SE-FR-28 | Support Markdown comments, replies and @mentions in task discussions. |
| SE-FR-29 | Notify users of relevant project events and approaching deadlines. |
| SE-FR-30 | Control access to projects and actions through current membership and roles. |

## 6. Nonfunctional requirements

Each target is an acceptance test (§20.4). Record the measured value in `TEST_CASES.md`.

| ID | Target | How to measure |
| --- | --- | --- |
| SE-NFR-01 | Money exact to the cent; percentages to 0.01%. | Compare every total and percentage with an independent `Decimal` calculation, including 0.10 + 0.20 = 0.30 and half-up rounding cases (2.675 → 2.68, 1.005 → 1.01). |
| SE-NFR-02 | Reports contain authorized data only. | As a member, no other person's hours, tasks or money appear in any detail row, total, chart, widget or export. |
| SE-NFR-03 | A simple interface for soft deadlines. | Add, edit, re-prioritize, complete and remove a soft deadline inline on the task page, each in at most 3 interactions, with no page change. |
| SE-NFR-04 | Deadline changes save within **5 s**. | Time from pressing Add or Save to the persisted server response, checked by reading it back. Also measure on Fast 3G. |
| SE-NFR-05 | Works in Chrome, Edge, Firefox and Safari. | Run the functional browser tests in Playwright's Chromium, Firefox and WebKit. Use standard CSS only (custom properties, Flexbox, Grid). |
| SE-NFR-06 | Account and profile data travel only over HTTPS. | With `FORCE_HTTPS=true`, plain HTTP gets a 307 redirect to HTTPS, and every response carries HSTS. |
| SE-NFR-07 | Responsive widgets, never overlapping. | Zero overlapping widget rectangles on the dashboard at 1440, 1024, 768 and 390 px wide. |
| SE-NFR-08 | Dashboard widgets load within **3 s**. | From navigation start to every visible widget showing its data. Measure warm, and cold on Fast 3G. Show the value on the page as "loaded in N ms". |
| SE-NFR-09 | Projects with **50 or more members** work without slowdown. | Create a project with 60 members. Listing, board, members page and progress must use the same number of SQL queries as with 5 members, and each response must stay under 500 ms locally. |
| SE-NFR-10 | Progress indicators update within **2 s** of a task change. | Two browser sessions: change a task in one and time the progress bar update in the other. |
| SE-NFR-11 | Every task, comment and notification request is checked against current membership and role. | Direct API calls that bypass the UI, before and after a role change or removal, get the correct 403 on the very next request. |
| SE-NFR-12 | Mention and project-event notifications arrive within **2 s**. | Two browser sessions: post an @mention in one and time the toast in the other. |

## 7. Use cases and workflow rules

"Server" means the FastAPI backend. The matching RLS policy or trigger in `supabase/migrations/` is the second lock (§8.3). Every message in quotes is exact text.

### UC-01 Manage project costs (Jon; SE-FR-01–03)

- Check financial access (owner or manager) before reading or writing anything. A member gets 403 `"Access denied"` and no financial data at all, including counts and totals.
- Show four separate figures: **Bid**, **Budget**, **Stage costs** and **Expenses**. Never add bids, budgets and expenses together.
- Stage-cost total = the exact sum of the stage costs the caller may see. Label it **"Total"** when every stage of the project is included and **"Subtotal"** when only some are (for example, a filter or search is active).
- An expense needs a category, description, amount and date. Categories: `labor`, `materials`, `software`, `equipment`, `travel`, `services`, `other`. An expense may name a stage of the same project. Otherwise: 400 `"That stage does not belong to this project"`. An unknown category: 400 `"Unknown expense category"`.
- The expense table can be searched by description, filtered by category, stage and date range, and sorted by any column (date, category, description, stage, amount) in either direction. Search, filter and sort apply only to permitted rows and use database indexes.
- Invalid input shows the error and keeps the entered values. If permission was revoked meanwhile, nothing is saved. A failed save keeps the input and offers Retry or Cancel.
- **Budget usage:** expenses as a percentage of budget, to 2 decimals. Show N/A when the budget is 0. When expenses exceed the budget, show the figure in the danger color with the text "Over budget by $X" (never color alone).
- **Labor breakdown card:** per stage, show the hourly rate, estimated hours, estimated labor (rate × estimated hours) and actual labor (rate × finished hours logged against that stage). Each product is rounded once, half-up, to the cent. It is a comparison only and never added into any total. A missing input shows **N/A**.

### UC-02 Review project performance (Jon; SE-FR-04–05)

- Check report access first. Owners and managers see team-wide and per-person figures. A member sees only their own: every query is filtered by their user id, so nothing else reaches a total or a chart. The page shows the badge "Only your hours".
- The caller selects a period (default: the last 4 weeks). The start must be on or before the end (400 `"Start date must be on or before end date"`), and the range is at most one year (400 `"Reports are limited to a one-year range"`).
- Report estimated, assigned and actual hours separately for the period.
- Efficiency = estimated ÷ actual × 100, to 2 decimals. It is **N/A** when there is no estimate or no actual time.
- Completion % = done ÷ total tasks in scope × 100, to 2 decimals.
- Show: completion (done / total, %), the three hour totals, efficiency, weekly actual hours (bar chart), completion % at the end of each week (line chart), per-person estimated / assigned / actual (grouped bars; owners and managers only), and a per-task table (estimate, actual, efficiency) sorted by due date.
- No records in the period gives an empty report with zero values and N/A where undefined, not an error. A load failure offers Retry or Cancel and keeps the current selection.
- If the user switches projects quickly, ignore any response for a project that is no longer selected.

### UC-03 Record project hours (Jon; SE-FR-04)

- Only owners and managers set a task's **estimated hours** and **assigned hours**. Otherwise: 403 `"Only owners and managers can set estimated or assigned hours"`.
- Every member logs their own **actual hours** on a task they can see. A manual entry has a date (not in the future: 400 `"Hours cannot be logged for a future date"`), hours greater than 0 and at most 24, an optional stage of the same project, and an optional note of up to 300 characters.
- An empty request: 400 `"Provide estimated, assigned or actual hours"`.
- Hours are three distinct quantities and are never mixed.

### UC-04 Track time with a task timer (Jon; SE-FR-04)

- Start, pause, resume and stop a timer on a task. Each person has at most **one running timer**, enforced by a partial unique index (`user_id` where `ended_at IS NULL`). Starting a second one: 409 `"Stop your running timer before starting another"`.
- `paused_seconds` accumulates the paused intervals. Pausing twice: 400 `"Timer is already paused"`. Resuming when not paused: 400 `"Timer is not paused"`. No timer running: 404 `"No running timer"`.
- On stop, store `duration_seconds = end − start − paused` as an exact integer (a pause still open at stop counts as paused), and `duration_hours = round_half_up(duration_seconds / 3600, 2)`.
- Report sums add the seconds first and round once at the end.
- Show a short entry as, for example, "6 s" or "< 0.01 h", never "0.00 h". A manual entry of 0 hours is refused.
- A timer may name a cost stage of the task's project. A trigger and the server both reject a stage from another project.
- After saving, the timer and the recent entries update everywhere that user is signed in (realtime `timer` event).
- Timer states: running = success color, paused = warning (yellow), stopped = neutral. Each state also has a text label.

### UC-05 / UC-06 Create or edit a soft deadline (Preethi; SE-FR-06, 08, 09)

- The task must have a final due date. Otherwise show `"Add a final due date to this task before setting soft deadlines."`
- Enter a title (1–120 characters), date, time and priority (`high` / `medium` / `low`, default medium).
- The soft deadline must be strictly earlier than the task's final due date: `"Soft deadline must be earlier than the task's final due date."` The form checks this instantly. The server checks it on every create and edit (400, same text), and a database trigger checks it again.
- A rejected **create** saves nothing and keeps the form values. A rejected **edit** leaves the saved value untouched; the server's 400 response carries the original record, and the form restores it.
- Moving a task's due date to on or before any of its soft deadlines is refused: 400 `"The final due date must be later than all of this task's soft deadlines"`.
- A save must persist within **5 s**. On timeout, retry once with the same `Idempotency-Key`. If that also fails, show a warning with Retry and Cancel and keep the input.
- Display the saved date, time and priority.

### UC-07 Display, remove, prioritize and complete soft deadlines (Preethi; SE-FR-07–10)

- Every project member can see soft deadlines. Owners and managers manage all of them. A member manages only those on tasks assigned to them; otherwise 403 `"Access denied"`.
- List them on the task page sorted by date. Each row reads `{title} · {Mon D, h:mm AM/PM} · {High|Medium|Low} · {state}`, where the state is **Upcoming**, **Due soon** (within 24 h), **Overdue** or **Done**. Example: "Slides draft · Dec 11, 12:00 PM · High · Upcoming".
- When the task itself is done, its soft deadlines never show "Due soon" or "Overdue".
- Completing one sets `is_completed` and `completed_at`, strikes the title through, and survives a reload. Unticking reopens it.
- Deleting one asks for confirmation in the shared dialog.
- Priority changes inline through the shared Select. Show priority as text plus a color; never color alone.

### UC-08 Create account (Tyler; SE-FR-11)

- Rate-limited per IP address (§11.4).
- **Username:** 3–30 characters, letters, numbers or underscores, unique ignoring case. Error: `"Username must be 3-30 characters: letters, numbers or underscores"`.
- **Email:** valid format, at most 254 characters, unique ignoring case. Error: `"Enter a valid email address"`.
- **Password:** at least 8 characters, at most 72 bytes in UTF-8, at least one uppercase letter, one lowercase letter, one number and one special character. The form shows a live checklist under the field: "At least 8 characters", "One uppercase letter", "One lowercase letter", "One number", "One special character". On submit with unmet rules, it shows `"Password needs: "` followed by the unmet rules in lowercase, joined with ", " (example: `"Password needs: one uppercase letter, one number, one special character"`). The server sends its own 422 field error if the browser check is bypassed.
- **Confirm password:** `"Passwords do not match"`.
- Uniqueness errors appear under the field concerned. Two simultaneous sign-ups with the same name: the loser gets `"That username or email was just taken. Try another."`
- Store the password only as a bcrypt hash (12 rounds). New users get theme `dark`, color vision `none`, default project type `work`, and the default notification preferences (§9.2).
- On success, send no session. Redirect to Log in with the banner `"Account created. Log in to continue."` and the email already filled in.

### UC-09 Log in (Tyler; SE-FR-11)

1. Rate-limit per IP address (§11.4).
2. Find the account by email or username, ignoring case. Lock the row for the update.
3. **Check the lock before the password.** A locked account gets 423 `"Account is locked due to multiple failed attempts. Check your email for the unlock link."` The page shows the heading "Account locked" with that text. An expired lock resets the counter to 0.
4. A wrong password (or an unknown account) gets 401 `"Invalid email or password"`. For an unknown account, still verify against a dummy hash so the response time does not reveal whether the account exists. A wrong password for a real account increments `failed_login_attempts`.
5. At **5** failures, set `locked_until = now + 30 min` and email a single-use unlock link (UC-10).
6. Success resets the counter. **2FA is mandatory** when `REQUIRE_MFA=true` (the default):
   - If the account has TOTP enabled, the response is `{mfa_required: true, temp_token}`. The temp token is valid for 5 min.
   - If not, the response is `{mfa_enrollment_required: true, temp_token, secret, otpauth_uri}`. The user adds the key to an authenticator app and confirms with a code. Only then is TOTP enabled and a session issued.
   - A wrong code also counts toward the 5-failure lockout. Messages: 401 `"Invalid verification code"`; an expired or invalid temp token: 401 `"Your sign-in session expired. Sign in again."`
7. In demo mode, the code `123456` (`DEMO_MFA_CODE`) is also accepted.
8. A verified code issues a session: `{access_token, token_type: "bearer", user}`. Redirect to the dashboard.

### UC-10 Unlock account (Tyler; SE-FR-11)

- The decision: an emailed, signed, **single-use** unlock token valid for **24 h**. Its `jti` is stored on the user and cleared when used.
- The link is `${FRONTEND_URL}/login?unlock_token=…`. The Log in page posts it to `/api/auth/unlock`, then removes it from the address bar with `history.replaceState`.
- Success clears the lock and the counter, never changes the password, and shows `"Your account is unlocked. You can sign in now."` A bad, used or expired token: 400 `"This unlock link is invalid or has expired."`
- Without the link, the lock simply expires after 30 min.

### UC-11 Reset a forgotten password (Tyler; SE-FR-11)

- The request always answers 200 `"If an account with that email exists, check your inbox for a reset link."`, whether or not the account exists.
- For an existing account, email a single-use reset link valid for **30 min**: `${FRONTEND_URL}/reset-password?token=…`. A new request replaces any older link.
- Confirm needs a valid token and a password that passes UC-08's rules. Success: `"Your password was updated. Sign in with your new password."` A bad, used or expired token: 400 `"This reset link is invalid or has expired. Request a new one."`, and the page offers to send a new link.
- A reset **never unlocks** a locked account, and an unlock never changes a password.
- A password change ends every earlier session, including open WebSocket connections (§11.2).

### UC-12 Create project (Saaqib; SE-FR-16)

- Name (1–120 characters) and deadline are required. Description, status (`planning`, `active`, `on_hold`, `completed`, `archived`; default `active`) and type (default: the user's default project type) are also collected. The deadline must be in the future: `"Deadline must be in the future"`. Form errors: `"Project name is required"`, `"Choose a project type"`, `"Choose a deadline"`.
- Members are entered as **chips**: type a username and press Enter, Tab or comma. Check every listed username in **one** database query. If any are unknown, create nothing and answer 422 with the error `"Some usernames were not found"` and the list of unknown usernames. The dialog marks those chips in the danger color, each with a remove button. After the user removes them, the very next click on Create project must succeed.
- The creator becomes the project's **owner**. Listed members are added directly as `member` (UC-12 adds listed members; the invitation flow belongs to UC-19) and each gets a `member_added` notification.
- Create three default feature lists: "Planning", "Build" and "Testing".
- Save, open the new project's page, and push the new card live to every member's Projects page and dashboard (`project_created` event).
- Must work with 50 or more members (SE-NFR-09).

### UC-13 Customize project card (Saaqib; SE-FR-17)

- Each user sets each card's color and order for themselves (`project_members.card_color`, `card_order`). Colors: 8 presets (#6366F1, #0EA5E9, #10B981, #F59E0B, #EF4444, #EC4899, #8B5CF6, #64748B) or a custom hex. Invalid input: `"Card color must be a hex value like #6366F1"`.
- Reorder by dragging, plus always-visible "Move earlier" and "Move later" buttons (not shown only on hover).
- Both are saved and restored in later sessions.

### UC-14 Export project to calendar (Saaqib; SE-FR-19)

See §14.1. The user picks which deadline kinds to include: project deadline, task due dates and soft deadlines. Export only deadlines the member may see. With nothing selected or nothing found, show `"Nothing to export"`. Google and Outlook ask for OAuth consent first; declining cancels and shares nothing. iCal downloads at once, and the result reads, for example, `"1 deadline saved to Capstone-Showcase-deadlines.ics"`. Google and Outlook create one event per deadline, then show `"n deadlines added"`. On failure, show the error and offer Retry.

### UC-15 Export project data to a spreadsheet (Saaqib; SE-FR-20)

See §14.2. Only permitted records and fields. Excel returns an `.xlsx` download. Google Sheets returns a link to the new sheet, or a clear "not set up" error. Empty: `"Nothing to export"`. Never claim success without it.

### UC-16 Manage dashboard widgets (Myoram; SE-FR-21–23, 25)

- **Add**, **remove**, **hide** (the widget stays but is marked hidden; it can be shown again) and **restore default** (confirmed in the shared dialog).
- A widget id that does not exist or is not the caller's: 404 `"Widget unavailable"`. An invalid action, such as adding a type that is already on the dashboard or removing one that is not there: 400 `"Invalid action"`.
- An added widget goes to the first free slot: scan rows from the top and columns from the left (§13.4).
- Widgets show only data the user may access. Example: the cost summary lists only projects where the user is an owner or manager, and otherwise shows "No projects with cost access".
- Toasts: `"{Widget title} removed"`, `"{Widget title} hidden"`, `"Default layout restored"`.

### UC-17 Rearrange and save the layout (Myoram; SE-FR-24)

- In Customize mode, drag a widget by its six-dot handle. While dragging, the outline is green over free space and red over another widget.
- Dropped on another widget, it snaps back to its original position. The server also rejects an overlap: 409 `"Widget overlaps with an existing widget"`. A position outside the 12-column grid: 400 `"Widget must stay inside the dashboard grid"`.
- Save every valid move immediately. If the save fails or takes more than 5 s, retry once with the same Idempotency-Key and show the outcome. If the retry fails, snap back and warn "Layout not saved".
- **Keyboard:** focus the handle, press Space to pick up, arrow keys to move one cell (the widget may pass over others while moving), Space or Enter to drop (it lands only on a free spot, otherwise snaps back) and Esc to cancel. A live region announces each step.
- Saving a layout and restoring the default are separate operations.

### UC-18 Create and assign task (Aashwat; SE-FR-26–27)

- Title (1–200 characters) and due date are required: `"Title is required"`, `"Due date is required"` (form), and 422 `{"due_date": "Due date is required"}` (server).
- Only owners and managers create tasks or change assignees (`Membership.canAssignTasks()`). Otherwise: 403 `"Only owners and managers can create tasks"`. Members do not see the New task button.
- The assignee must be a current member: 400 `"Assignee must be a member of this project"`. A list from another project: 400 `"That list does not belong to this project"`.
- **Fields:** status (`todo`, `in_progress`, `review`, `done`), priority (`low`, `medium`, `high`, `urgent`), list, description (Markdown), tags (at most 10; each at most 30 characters of letters, numbers, spaces, `-` and `_`), estimated and assigned hours (managers only, UC-03).
- The new task appears on the board immediately, and its details open.
- **Who can change a task:** a member may update or complete only tasks assigned to them; owners and managers may change any task.
- `Task.moveTo(list, status, position)` reorders a column in one transaction. Positions stay dense and unique per column.
- Every change broadcasts `task_changed` and `progress` (§12). Setting status to `done` sets `completed_at`; leaving `done` clears it.
- Assigning a task notifies the assignee: `"{actor} assigned you “{task}”"`. A status change notifies the assignee and the creator if they opted in to project updates.

### UC-19 Manage project access (Aashwat; SE-FR-30)

- **Invite:** an owner or manager invites an existing user by username or email, choosing `manager` or `member`. This creates a **pending invitation**, not a membership.
  - The invitee gets an `invitation` notification and a live event. They accept or decline from Notifications.
  - Accepting creates the membership with the invited role. Declining records it.
  - Owners and managers see pending invitations on the People page and can cancel them.
  - A second pending invitation for the same person: 409 `"That person already has a pending invitation to this project"`. Already a member: 409 `"That person is already a member of this project"`.
  - **No account enumeration by email:** an invite by email for an address with no account answers exactly as if the invitation was sent. An invite by username may say `"No ProjectForge user has that username"` (usernames are visible to teammates).
- **Remove:** an owner or manager removes a member.
  - The dialog offers to reassign that person's open (not done) tasks to another current member, in the same transaction.
  - Errors: 400 `"Choose a different person to take over the tasks"` (the same person) and 400 `"Tasks can only be reassigned to a current project member"`.
  - The removed person gets `"You were removed from “{project}”"`, and the new assignee gets `"{n} task(s) in “{project}” were reassigned to you"`.
  - The removed person's next request to the project gets 403.
- **Last owner:** removing or demoting the last owner: 400 `"Project must have at least one owner"`. The check runs under a per-project lock (`SELECT … FOR UPDATE` on the project's owner rows) so two simultaneous requests cannot both succeed.
- **Person overview:** clicking a person on the People page opens `GET /api/people/{id}`. It shows their profile, the projects both people share, and the tasks assigned to them in those projects only. With no shared project, the answer is 404 `"Not found"`, the same as for an unknown id.

### UC-20 Change a member's role (Aashwat; SE-FR-30)

- The actor must be an owner or manager. Otherwise 403 and nothing changes.
- Only an owner may grant or remove the owner role (403 `"Only an owner can grant or remove the owner role"`).
- The last-owner rule applies (UC-19).
- Save, then notify the member: `"Your role in “{project}” changed from {old} to {new}"`. Send a `membership_changed` event so their open pages update. The new permissions apply on their very next request, because roles are read from the database on every request and never cached in the token.

### UC-21 Post a comment with a mention (Aashwat; SE-FR-28–29)

- An empty or whitespace-only comment shows `"Comment can't be empty"` under the box. The Comment button stays enabled, so the message can appear. The limit is 10,000 characters.
- **Markdown:** `**bold**`, `*italic*`, `` `code` ``, fenced code, `-` and `1.` lists, `> quotes`, and links (`http`, `https`, `mailto` or relative only). Sanitize on the server with nh3 before storing (§11.7). The browser renderer builds DOM nodes from a parsed tree and never inserts HTML strings.
- **Replies:** a comment may reply to a top-level comment on the same task (`parent_id`; one level deep). Replies show indented under their parent.
- **Mentions:** `@username` is matched against the project's current members.
  - A valid mention creates a `mention` notification (`"{author} mentioned you on “{task}”"`), delivered live within 2 s.
  - An `@name` that is not a member is kept as plain text, nobody is notified, and the comment is still posted. The author sees a warning, `"Comment posted with a warning"` / `"@{name} is not a project member and was not notified"`.
  - Typing `@` opens an autocomplete of members, navigable with the arrow keys, Enter and Esc.
- **Keyboard shortcuts:** Ctrl/⌘+B bold, Ctrl/⌘+I italic, Ctrl/⌘+Enter post. The hint shows ⌘ on macOS and Ctrl elsewhere.
- The heading "Comments (n)" updates immediately on post and delete, and live when another user comments (`comment_added`).
- Authors delete their own comments; owners and managers delete any. A deleted author shows as "Former member".

### UC-22 Notifications and deadline reminders (Aashwat; SE-FR-29)

- **Kinds:** `mention`, `assignment`, `role_change`, `member_added`, `member_removed`, `invitation`, `deadline_reminder`, `soft_deadline_reminder`, `task_reassigned`, `project_update`, `system`.
- **Preferences** (Settings): `task_assignments` (assignment, task_reassigned), `mentions`, `deadline_reminders` (both reminder kinds) and `project_updates`. Defaults: on, on, on, off. Role, membership, invitation and system notices are always delivered.
- A notification about a project is created only for people who are members at that moment (invitations excepted).
- **Reminder job:** a background job runs every `REMINDER_INTERVAL_SECONDS` (default 300; 0 disables it). For each open task and each incomplete soft deadline due within the next 24 h, it notifies the assignee once, deduplicated by `dedupe_key` (unique per user). It skips done tasks and completed soft deadlines. It must not crash or error when nothing is due.
- In demo mode, `POST /api/reminders/run` runs the job once and returns how many reminders it created (0 is a valid answer).
- Delivery is live (toast plus an updated bell count). The Notifications page lists them newest first. Clicking one opens its link and marks it read. "Mark all read" is available.

## 8. Roles and permissions

### 8.1 Matrix

| Action | Owner | Manager | Member |
| --- | --- | --- | --- |
| View the project, tasks, comments, soft deadlines | Yes | Yes | Yes |
| Edit project details and status; manage feature lists | Yes | Yes | No |
| Delete the project | Yes | No | No |
| Invite, remove members; change roles (owner role: owners only) | Yes | Yes | No |
| Create, edit any, assign tasks | Yes | Yes | No |
| Update or complete a task assigned to them | Yes | Yes | Yes |
| Create or edit soft deadlines | Yes | Yes | On tasks assigned to them |
| Comment, reply, mention; delete own comments | Yes | Yes | Yes |
| Delete anyone's comment | Yes | Yes | No |
| View or edit bids, budgets, stage costs, expenses | Yes | Yes | No (403) |
| Set estimated and assigned hours | Yes | Yes | No |
| Log their own actual hours and use the timer | Yes | Yes | Yes |
| View performance reports | Team and individuals | Team and individuals | Own only |
| Export | Only what the role can view | Only what the role can view | Only what the role can view |
| Customize their own card color and order | Yes | Yes | Yes |

### 8.2 One helper per layer

- **Backend (authoritative):** `backend/app/core/permissions.py` provides
  - `require_project_role(db, user_id, project_id, allowed_roles) -> ProjectMember`. It answers 403 `"Access denied"` when the user is not a member or lacks the role. It is one indexed point lookup on `(project_id, user_id)`.
  - `require_task_access(...)`.
  - `require_task_editor(...)`: owners and managers, or the assignee.
  - `can_assign_tasks(role)` and `is_manager(role)`.
  - The role sets `ALL_ROLES`, `MANAGERS` and `OWNERS`.

  Every router calls these before any read or write.
- **Database (second lock):** `app_project_role(project_id)` and `app_current_user_id()` in the migrations, used by RLS policies and guard triggers (§9.4).
- **Web (display only):** `web/src/shared/permissions.ts` (`canManageProject`, `canAssignTasks`, `canSeeFinancials`, `canEditTask(role, task, userId)`, `canManageSoftDeadline`, `canDeleteProject`). It only shows or hides UI and is unit-tested against the matrix.

### 8.3 Rules that apply everywhere

- Roles come from the database on every request; never trust a role in a token or the request body.
- A user who is not a member of a project gets **403** on its endpoints (not 404) when the project exists. Unknown ids get 404.
- Responses never include rows from projects the caller is not a member of. Lists are filtered in SQL, not after loading.

## 9. Data model

### 9.1 Tables

All ids are UUIDs (`GUID` type: native `uuid` on PostgreSQL, `CHAR(36)` on SQLite). Timestamps are UTC-aware (`timestamptz`; on SQLite, stored as ISO UTC and always returned with a timezone). Money is `NUMERIC(12,2)`. Hours are `NUMERIC(8,2)`. JSON uses `jsonb` on PostgreSQL and `JSON` on SQLite. Every table has `created_at`, and mutable tables have `updated_at`.

**`user_profiles`**: `id`, `username` (30, unique), `email` (254, unique), `display_name` (80), `avatar_url` (500, nullable, `https://` only), `password_hash` (255), `mfa_enabled` (bool), `mfa_secret` (64, nullable), `failed_login_attempts` (int ≥ 0), `locked_until` (nullable), `unlock_token_jti` (64, nullable), `reset_token_jti` (64, nullable), `theme` (`light`|`dark`, default `dark`), `color_blind_mode` (`none`|`protanopia`|`deuteranopia`|`tritanopia`|`high_contrast`), `default_project_type` (`work`|`school`|`personal`), `notification_prefs` (JSON), `connected_accounts` (JSON, keys `google_calendar`, `outlook`, `google_sheets`), `created_at`, `updated_at`. Functional indexes on `lower(username)` and `lower(email)`.

**`projects`**: `id`, `name` (120), `description` (text), `status`, `project_type`, `deadline` (not null), `created_by` (FK → `user_profiles`, SET NULL), timestamps.

**`project_members`**: `id`, `project_id` (CASCADE), `user_id` (CASCADE), `role`, `card_color` (7, default `#6366F1`), `card_order` (int), `joined_at`. Unique `(project_id, user_id)`; indexes `(user_id)` and `(project_id, role)`.

**`project_invitations`** (migration 0004): `id`, `project_id` (CASCADE), `invitee_id` (CASCADE), `invited_by` (SET NULL), `role` (`manager`|`member`), `status` (`pending`|`accepted`|`declined`|`cancelled`), `created_at`, `responded_at`. Partial unique index on `(project_id, invitee_id)` where `status = 'pending'`.

**`task_lists`**: `id`, `project_id` (CASCADE), `name` (80), `position`, `created_at`. Index `(project_id, position)`.

**`tasks`**:
- Columns: `id`, `project_id` (CASCADE), `list_id` (SET NULL), `title` (200), `description` (text), `status`, `priority`, `assignee_id` (SET NULL), `due_date` (**not null**), `position`, `tags` (JSON list), `estimated_hours` and `assigned_hours` (nullable, ≥ 0), `completed_at`, `created_by`, timestamps.
- Indexes: `(project_id, status, position)`, `(project_id, list_id, position)`, `(assignee_id, status, due_date)`, `(project_id, due_date)`, `(list_id)`.

**`soft_deadlines`**: `id`, `task_id` (CASCADE), `project_id` (CASCADE; kept equal to the task's by trigger), `title` (120), `due_at`, `priority` (`high`|`medium`|`low`), `is_completed`, `completed_at`, `created_by`, timestamps. Indexes `(project_id, due_at)` and `(task_id, due_at)`.

**`comments`**: `id`, `task_id` (CASCADE), `project_id` (CASCADE; synced by trigger), `parent_id` (nullable, FK → `comments`, CASCADE), `author_id` (SET NULL), `body` (text, sanitized), timestamps. Indexes `(task_id, created_at)` and `(project_id)`.

**`notifications`**: `id`, `user_id` (CASCADE), `project_id` (CASCADE, nullable), `task_id` (CASCADE, nullable), `kind`, `message` (500), `link` (300), `is_read`, `dedupe_key` (200, nullable), `created_at`. Unique `(user_id, dedupe_key)`. Indexes `(user_id, is_read, created_at DESC)`, `(user_id, created_at DESC)`, `(task_id)` and `(project_id)`.

**`dashboard_widgets`**: `id`, `user_id` (CASCADE), `widget_type` (40), `grid_x` ≥ 0, `grid_y` ≥ 0, `width` 1–12, `height` 1–12, `is_hidden`, timestamps. Unique `(user_id, widget_type)`.

**`project_financials`**: `project_id` (PK, CASCADE), `bid_amount` ≥ 0, `budget_amount` ≥ 0, `currency` (3, default `USD`), `updated_by`, `updated_at`.

**`stage_costs`**: `id`, `project_id` (CASCADE), `stage_name` (80), `amount` ≥ 0, `hourly_rate` (money, nullable, ≥ 0), `estimated_hours` (nullable, ≥ 0), `position`, `notes` (text), timestamps. Index `(project_id, position)`.

**`expenses`**:
- Columns: `id`, `project_id` (CASCADE), `stage_cost_id` (SET NULL), `category`, `description` (300), `amount` ≥ 0, `expense_date` (date), `created_by`, timestamps.
- Indexes: `(project_id, expense_date, category)`, `(project_id, category)`, `(project_id, amount)` and `(stage_cost_id)`.

**`time_entries`**:
- Columns: `id`, `project_id`, `task_id` (CASCADE), `user_id` (CASCADE), `stage_cost_id` (SET NULL), `source` (`timer`|`manual`), `started_at`, `ended_at` (nullable, ≥ `started_at`), `paused_seconds` ≥ 0, `pause_started_at`, `duration_seconds` (nullable, ≥ 0), `duration_hours` (nullable, ≥ 0), `note` (300), `created_at`.
- Unique partial index `uq_time_entries_one_running_per_user` on `(user_id)` where `ended_at IS NULL`, on both PostgreSQL and SQLite.
- Indexes: `(project_id, user_id, started_at)`, `(user_id, ended_at)`, `(task_id)` and `(stage_cost_id)`.

That is 14 tables. Do **not** create tables named `Login Page`, `Sidebar`, `templates`, `pages` or `events`. Passwords and TOTP secrets live only on `user_profiles`.

### 9.2 Constants

- Default notification preferences: `{"task_assignments": true, "mentions": true, "deadline_reminders": true, "project_updates": false}`.
- Class-diagram operations to implement as named methods or functions:
  - `Membership.canAssignTasks()`
  - `Widget.overlaps(other)`, `Widget.moveTo(x, y)`, `Widget.hide()`
  - `Dashboard.restoreDefault()`
  - `Task.assignTo(member)`, `Task.moveTo(list, position)`
  - `User.unlockAccount(token)`
  - `ExportJob.generateFile()`, `ExportJob.sendToSheets()`

  Exports are generated on request and never stored.

### 9.3 Database layer

- `DATABASE_URL` (or `SUPABASE_DB_URL`) selects PostgreSQL. Rewrite `postgres://` and `postgresql://` to `postgresql+psycopg://`.
- With no URL, or when PostgreSQL is unreachable and `DB_FALLBACK_TO_SQLITE=true`, use the SQLite file `backend/projectforge.db` (`SQLITE_PATH`). On SQLite, turn on foreign keys and WAL.
- SQLite schema version: keep `SQLITE_SCHEMA_VERSION` in `core/database.py`. When the file's `PRAGMA user_version` differs, rename the file to `projectforge.db.bak-v<old>`, then create a new file and seed it. Never silently migrate data.
- Each request gets its own session. Commit explicitly. The PostgreSQL schema comes from the migrations. SQLite uses `Base.metadata.create_all` and must match the same constraints and indexes.
- **Error mapping** (global handler, never exposing SQL, table or column names):
  - A malformed UUID anywhere: 404 `"Not found"`.
  - Integrity error (a lost race): 409 `"That change conflicts with another update. Refresh and try again."`
  - Data error (out of range, too long): 400 `"Invalid value"`.
  - Pydantic validation: 422 `{"detail": "Please fix the highlighted fields.", "errors": {"<field>": "<message>"}}`, without the `"Value error, "` prefix.

### 9.4 Migrations (PostgreSQL / Supabase)

- **`0001_initial_schema.sql`**
  - Creates all tables except invitations, plus their indexes and `pgcrypto`.
  - Defines `app_current_user_id()`, which returns `auth.uid()` when present, else `current_setting('app.current_user_id', true)`.
  - Defines `app_project_role(p_project_id)` (SECURITY DEFINER, `search_path` pinned).
  - Enables **RLS on every table** with one policy set per table that follows the §8.1 matrix. Financial tables are owners and managers only. Members see only their own time entries. Notifications and widgets are self only.
  - Adds the trigger `enforce_soft_deadline_before_due`.
- **`0002_security_hardening.sql`**
  - `user_profiles`: self-only select and update, so other users can never read `password_hash` or `mfa_secret`. Validate `notification_prefs` and `connected_accounts` with check functions.
  - `guard_project_members` trigger: no self-promotion, only owners grant or remove the owner role, never zero owners, a membership cannot move to another project or person, and only the member changes their own card color and order. `app_can_bootstrap_owner` lets a project's creator insert themselves as the first owner.
  - `guard_tasks` trigger: the assignee must be a member, the list must be in the same project, a task cannot change project, the due date stays later than all soft deadlines, and only owners and managers change the assignee or the estimated or assigned hours.
  - `sync_project_from_task` triggers keep `project_id` on soft deadlines, comments and time entries equal to their task's.
  - `guard_expense_stage`: the stage must be in the same project.
  - Tightened policies for comments, time entries and notifications.
- **`0003_stage_labor.sql`**: `stage_costs.hourly_rate`, `stage_costs.estimated_hours`, `time_entries.stage_cost_id`, and the `guard_time_entry_stage` trigger.
- **`0004_project_invitations.sql`**: the invitations table, its RLS (inviter's managers see the project's invitations; invitees see their own), and the `invitation` notification kind.
- Trigger errors use SQLSTATE `42501` (permission) or `23514` (check), with the same text as the API messages.
- `supabase/seed.sql` holds an optional SQL version of the demo data.

The backend connects as a server role and enforces permissions itself. RLS and triggers hold the same rules for anyone reaching the database directly. Production must use PostgreSQL, because SQLite has no RLS.

---

## 10. API contract

### 10.1 General rules

- JSON over HTTPS under `/api`. Errors always have the form `{"detail": "<plain English>"}`; validation errors add `"errors": {field: message}`. Never return stack traces, SQL or the raw words "HTTP 403" as the message.
- Money is sent as **strings** with two decimals (`"36870.85"`). Hours are numbers with at most two decimals. Percentages are numbers with two decimals, or `null` for N/A.
- Every authenticated endpoint requires `Authorization: Bearer <access token>`. There are no cookies, and tokens never appear in URLs.
- `Idempotency-Key` header (at most 128 characters) on POST, PUT, PATCH and DELETE outside `/api/auth/`:
  - The server caches the response for 10 minutes. The cache key is a hash of the caller, method, path, query, key and body.
  - A repeat returns the cached response with the `Idempotent-Replayed: true` header. Concurrent duplicates wait for the first to finish.
  - The cache holds at most 1,000 entries and 8 MB, and responses with status 500 or above are not cached.
- Request bodies over **1 MB** get 413 `"Request body is too large"`. This applies to a declared Content-Length and to a chunked body.

### 10.2 Endpoints

Roles: **A** any signed-in user, **M** member of the project (any role), **MG** owner or manager, **O** owner, **Self** the caller's own data, **Demo** demo mode only (404 `"Not found"` otherwise).

**Auth (`/api/auth`)**

| Method and path | Who | Behavior |
| --- | --- | --- |
| POST `/signup` | public, rate-limited | UC-08. 201 `{message, user}`; 422 with field errors. |
| POST `/login` | public, rate-limited | UC-09. Returns `mfa_required` or `mfa_enrollment_required` with a `temp_token`; 401, 423, 429. |
| POST `/verify-mfa` | public, rate-limited | `{temp_token, code}` → `{access_token, token_type, user}`. Completes enrollment when needed. |
| POST `/unlock` | public | `{unlock_token}` → UC-10. |
| POST `/reset-password/request` | public, rate-limited | `{email}` → the same 200 message every time. |
| POST `/reset-password/confirm` | public, rate-limited | `{token, new_password}` → UC-11. |
| GET `/me` | A | The current user (never the hash or secret). |
| POST `/mfa/setup`, `/mfa/enable`, `/mfa/disable` | A | TOTP enrollment from Settings. `disable` is refused while `REQUIRE_MFA=true`. Errors: `"Start two-factor setup first"`, `"Two-factor authentication is already on"`, `"Two-factor authentication is already off"`, `"Invalid verification code"`. |
| GET `/demo-users` | Demo | Seeded accounts that exist: username, display name, role label (Owner, Manager or Member in "ProjectForge Platform"), 2FA flag. |
| POST `/demo-switch` | Demo | `{username}` → session for a seeded demo account only (403 `"Only seeded demo accounts can be switched to"`; 404 `"Demo user not found"`). Not rate-limited; skips 2FA. |
| GET `/dev-outbox` | Demo | The last 50 emails, **filtered to `DEMO_INBOX_EMAILS`** (the seeded demo accounts) so nobody can read another account's reset link. |

**Settings:** GET and PUT `/api/settings/profile` (Self). Fields: display name, username (`"That username is already taken"`), avatar URL (`"Avatar URL must start with https://"`), theme, color vision, default project type, notification preferences.

**Projects and calendar**

| Method and path | Who | Behavior |
| --- | --- | --- |
| GET `/api/projects` | A | The caller's projects, in their card order. Each has the caller's role, card color and order, progress %, member count and next deadline. |
| POST `/api/projects` | A | UC-12. 201 project detail; 422 with `unknown_usernames`. |
| GET `/api/projects/{id}` | M | Detail, members, lists, progress. |
| PUT `/api/projects/{id}` | MG | Edit name, description, status, type, deadline. An empty body: 400 `"Nothing to update"`. |
| DELETE `/api/projects/{id}` | O | 204; broadcasts `project_deleted`. |
| PATCH `/api/projects/{id}/card-customization` | M | Caller's own `card_color` and `card_order`; renumbers the caller's other cards densely. |
| GET `/api/projects/{id}/progress` | M | `{overall: {done, total, pct}, lists: [{id, name, done, total, pct}]}`. |
| GET `/api/calendar/events?start&end&project_id` | A | Project deadlines, task due dates and soft deadlines from the caller's projects. The end must be after the start (400 `"End must be after start"`), and the range is at most 400 days (400 `"Calendar range is limited to 400 days"`). |

**Lists and tasks**

| Method and path | Who | Behavior |
| --- | --- | --- |
| GET, POST `/api/projects/{id}/lists` | M / MG | Feature lists. |
| PUT, DELETE `/api/lists/{id}` | MG | Rename, reorder, delete. Deleting sets the list's tasks to no list (`"List not found"` when missing). |
| GET `/api/projects/{id}/tasks?status&list_id&assignee_id&tag&priority&q` | M | Board data. |
| GET `/api/my/tasks` | A | The caller's open tasks across projects, soonest first. |
| POST `/api/projects/{id}/tasks` | MG | UC-18. 201. |
| GET, PUT, DELETE `/api/tasks/{id}` | M / editor / MG | Detail (includes soft deadlines and the comment count); update; delete. |
| PATCH `/api/tasks/{id}/move` | editor | `{status, list_id, position}` → the updated column(s). |
| GET `/api/projects/{id}/tags` | M | The distinct tags in use. |

**Soft deadlines:** GET `/api/projects/{id}/soft-deadlines` (M); GET and POST `/api/tasks/{id}/soft-deadlines`; PUT `/api/soft-deadlines/{id}`; PATCH `/api/soft-deadlines/{id}/complete` `{is_completed}`; DELETE `/api/soft-deadlines/{id}`. Missing: `"Soft deadline not found"`.

**Comments and notifications**

| Method and path | Who | Behavior |
| --- | --- | --- |
| GET, POST `/api/tasks/{id}/comments` | M | POST `{body, parent_id?}` → 201 `{comment, warnings: [..]}`. |
| DELETE `/api/comments/{id}` | author or MG | 204 (`"Comment not found"`). |
| GET `/api/notifications?unread_only&limit` | Self | `{items, unread_count}`. |
| PATCH `/api/notifications/read-all`, `/api/notifications/{id}/read` | Self | (`"Notification not found"`). |
| POST `/api/reminders/run` | Demo, A | Runs the reminder job once → `{created: n}`. |

**Members, invitations, people**

| Method and path | Who | Behavior |
| --- | --- | --- |
| GET `/api/projects/{id}/members` | M | Members with role, open-task count and joined date (`"Member not found"`). |
| POST `/api/projects/{id}/members/invite` | MG | `{username_or_email, role}` → 201 pending invitation. |
| GET `/api/projects/{id}/invitations` | MG | Pending invitations. |
| DELETE `/api/projects/{id}/invitations/{inv}` | MG | Cancel. |
| GET `/api/invitations` | Self | My pending invitations. |
| POST `/api/invitations/{inv}/accept`, `/decline` | invitee | Accepting creates the membership and broadcasts `membership_changed`. |
| DELETE `/api/projects/{id}/members/{user_id}?reassign_to=` | MG | UC-19 removal. |
| PATCH `/api/projects/{id}/members/{user_id}/role` | MG | UC-20. |
| GET `/api/people/{user_id}` | A | UC-19 overview, shared projects only; 404 otherwise. |

**Dashboard (`/api/dashboard`; Self)**

| Method and path | Behavior |
| --- | --- |
| GET `/widgets` | `{grid_columns: 12, widgets: [{id, widget_type, title, grid_x, grid_y, width, height, is_hidden, data}], available: [types not on the dashboard]}`. Each widget's data comes in the **same response** (one request loads the dashboard). Creates the default layout on first use. |
| POST `/widgets` | `{widget_type, grid_x?, grid_y?}` → the requested spot if free, else the first free slot. |
| DELETE `/widgets/{id}` | Remove. |
| PATCH `/widgets/{id}/hide` | `{hidden: bool}`. |
| POST `/widgets/restore-default` | Replaces all of the caller's widgets with the default layout. |
| PUT `/widgets/{id}/position` | `{grid_x, grid_y}` → 200, 400 or 409. |

**Costs (`/api/projects/{id}`; MG unless noted)**

| Method and path | Behavior |
| --- | --- |
| GET `/costs?q&category&stage_id&date_from&date_to&sort&dir` | `{financials: {bid, budget, currency}, stages: [...], stage_total: {amount, label: "Total"\|"Subtotal", included, of}, expenses: [...], expense_total, budget_used_pct, over_budget_by, labor: [{stage_id, stage_name, hourly_rate, estimated_hours, logged_hours, estimated_labor, actual_labor}]}`. Missing inputs are `null` (shown as N/A). |
| GET `/stages` | **M**: stage ids and names only, for the timer's stage picker. No amounts. |
| PUT `/financials` | Bid and budget. |
| POST, PUT, DELETE `/stage-costs[/{stage_id}]` | (`"Stage cost not found"`). |
| POST, PUT, DELETE `/expenses[/{expense_id}]` | (`"Expense not found"`). |

**Time and reports**

| Method and path | Who | Behavior |
| --- | --- | --- |
| POST `/api/projects/{pid}/tasks/{tid}/hours` | M (actual) / MG (estimated, assigned) | UC-03. |
| GET `/api/time-entries/timer/active` | Self | The running or paused timer, or `null`. |
| POST `/api/time-entries/timer/start` `{task_id, stage_cost_id?}` | M | 201. |
| POST `/api/time-entries/timer/pause`, `/resume`, `/stop` | Self | UC-04. |
| GET `/api/time-entries?project_id&user_id&start&end` | Self / MG for others | Members only ever get their own entries, even if they pass `user_id`. |
| DELETE `/api/time-entries/{id}` | owner of the entry / MG | (`"Time entry not found"`). |
| GET `/api/projects/{id}/reports/performance?start_date&end_date` | M (scoped) | UC-02: `{scope: "team"\|"self", people: [...], totals, weekly_hours, weekly_progress, completion, tasks}`. |

**Exports (`/api/projects/{id}/export`; M)**

| Method and path | Behavior |
| --- | --- |
| POST `/calendar` | `{target: "ical"\|"google"\|"outlook", include: {project, tasks, soft_deadlines}}`. For iCal: a `text/calendar` attachment, with `Content-Disposition: attachment; filename="<Safe-Name>-deadlines.ics"` and `X-Export-Count: n`. For Google and Outlook: `{authorization_url}`. |
| POST `/calendar/complete` | `{provider, code, state}` → `{added, message}`. |
| POST `/spreadsheet` | `{target: "xlsx"\|"google_sheets"}`. For xlsx: the attachment `<Safe-Name>-export.xlsx` with `X-Export-Count`. For Sheets: `{url, record_count}` or a "not set up" error. |

**Meta:** GET `/api/health` → `{"status": "ok", "database": "postgresql"|"sqlite", "demo_mode": bool}`. WebSocket `/ws` (§12). Any other path that is not `/api` or `/ws` serves the built SPA's `index.html`.

CORS: allow only `CORS_ORIGINS` (default `http://localhost:5173`, `http://127.0.0.1:5173`) with credentials **off**. Methods GET, POST, PUT, PATCH, DELETE and OPTIONS. Headers `Authorization`, `Content-Type` and `Idempotency-Key`. Expose `Content-Disposition`, `X-Export-Count` and `Retry-After`.

## 11. Authentication and security

### 11.1 Passwords

- bcrypt through passlib (`BCRYPT_ROUNDS`, default 12).
- Rules as in UC-08. The server returns `"Password must contain <rules>."` as the field error.
- Verifying with an unknown user still runs bcrypt against a dummy hash computed at startup.

### 11.2 Tokens

- JWT HS256. The algorithm is **pinned in code**, never read from the token header. A token naming any other algorithm, including `none`, is rejected.
- Required claims: `exp`, `iat`, `sub`, `typ` and `jti`. The `jti` is `secrets.token_urlsafe(32)` (256 bits).
- Token types and lifetimes:

  | Type | Lifetime | Setting |
  | --- | --- | --- |
  | `access` | 480 min | `ACCESS_TOKEN_MINUTES` |
  | `mfa` | 5 min | `MFA_TOKEN_MINUTES` |
  | `reset` | 30 min | `RESET_TOKEN_MINUTES` |
  | `unlock` | 1440 min | `UNLOCK_TOKEN_MINUTES` |

- Reset and unlock tokens are single use: the server compares the stored `jti` with `hmac.compare_digest`, then clears it.
- Access tokens carry `cv`, an HMAC-SHA256 of the user's current password hash keyed with `JWT_SECRET`. Changing the password changes `cv`, so every older session fails with 401. The realtime hub also closes that user's sockets.
- `JWT_SECRET`:
  - It must be at least 32 characters (otherwise the app refuses to start) and is required when `ENVIRONMENT=production`.
  - In development, a random secret is generated and kept in `backend/.dev_jwt_secret`, which is ignored by Git.
- The browser keeps the access token in `sessionStorage` and sends it only in the `Authorization` header. On a 401, it clears the token and returns to Log in with "Your session expired. Log in again."

### 11.3 Lockout

`LOCKOUT_THRESHOLD=5` failures (wrong passwords and wrong 2FA codes) lock the account for `LOCKOUT_MINUTES=30`. The lock is checked before the password. All of this happens inside a row-locked transaction, so parallel guesses cannot skip the counter.

### 11.4 Rate limiting

- A sliding window of `RATE_LIMIT_REQUESTS=5` per `RATE_LIMIT_WINDOW_SECONDS=60`, keyed by `client IP + path`. It covers POST to `/api/auth/signup`, `/login`, `/verify-mfa`, `/reset-password/request` and `/reset-password/confirm`.
- Over the limit: 429 `"Try again later"` with `Retry-After: <seconds>`. The page shows "Try again later" and counts down.
- The limiter tracks at most 10,000 addresses, evicting the oldest, and its memory stays bounded.
- The client IP is the socket peer. `X-Forwarded-For` is never trusted directly. Uvicorn's `--proxy-headers` with `FORWARDED_ALLOW_IPS` set to the Compose network only (§19) supplies the real client address behind the tunnel.
- A request arriving from outside the trusted proxy network with a client-supplied `CF-Connecting-IP` header gets 403.

### 11.5 Transport and headers

- **HTTPS:** `FORCE_HTTPS` defaults to on whenever demo mode is off. When on, plain HTTP gets a **307** redirect to HTTPS, and every response carries `Strict-Transport-Security: max-age=63072000; includeSubDomains`.
- **Every response:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **HTML responses** also get this CSP: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' ws: wss:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`. No inline scripts anywhere.

### 11.6 Account privacy

- No endpoint reveals whether an email is registered: log-in, reset, invite-by-email, the people overview and the demo inbox all follow this rule.
- Username existence is revealed only to signed-in users, in UC-12 (flagging unknown members) and in invite-by-username.

### 11.7 Untrusted text

- **Markdown sanitizer** (`core/sanitizer.py`, nh3):
  - Removes every HTML tag, and the entire contents of `script`, `iframe`, `object`, `embed`, `svg` and `style`.
  - Removes every `on*=` handler.
  - Removes every link whose scheme is not `http`, `https` or `mailto`, or relative, however it is disguised (mixed case, entities, tabs or newlines inside the scheme, `JaVaScRiPt:`, `java\tscript:`, `data:`, `vbscript:`).
  - Keeps Markdown text and @mentions.
- `clean_single_line()` and `clean_text()` strip control characters from names and titles.
- The browser renderer (`features/collaboration/markdown.ts` + `SafeMarkdown.tsx`) builds React elements only. `safeHref()` returns `null` for any unsafe scheme.
- **Spreadsheet formula guard:** a text cell that starts, after optional whitespace, with `=`, `+`, `-`, `@`, tab, CR, LF or their full-width forms (`＝ ＋ － ＠`) is prefixed with `'` so Excel and Sheets treat it as text.
- **iCal:** fold and escape text (`\\`, `;`, `,`, newlines). A title like `x\r\nBEGIN:VALARM` stays one SUMMARY line.
- Every regular expression runs in linear time. Unit-test each with 100,000-character adversarial input finishing in under 100 ms.

### 11.8 Demo mode

- `DEMO_MODE` defaults to true outside production. It enables the demo accounts box, the sidebar role switcher, `DEMO_MFA_CODE` and the demo inbox.
- With `ENVIRONMENT=production`, start-up **refuses** `DEMO_MODE=true` unless `ALLOW_PUBLIC_DEMO=true` is also set, and the error message says so.
- `DEMO_INBOX_EMAILS` holds the seeded demo team's emails. The optional test accounts (§17.4) are added only when `ENVIRONMENT != production`.

## 12. Realtime

- **Connection:** one WebSocket per signed-in tab at `/ws`. The token is **never in the URL**.
- **Handshake:** the client's first message must be `{"type": "auth", "token": "<access>"}`. The server answers `{"type": "connected"}`. An unauthenticated socket is closed after **5 s** with code 4401, and so is an invalid token.
- **Keepalive:** `{"type": "ping"}` → `{"type": "pong"}` every 25 s.
- **Reconnect:** the client reconnects with exponential backoff from 1 s to 30 s with jitter, and the sidebar badge shows **Live** (green) or **Offline** (grey).
- **Recipients** are computed at send time from current membership (or the single target user), never from a cached list. Removing a member stops their events at once.
- **Events:**

  | Event | Payload | Sent to |
  | --- | --- | --- |
  | `progress` | `project_id, overall, lists` | project members |
  | `task_changed` | `project_id, task_id, action` (created, updated, moved, deleted, completed, reopened) | project members |
  | `comment_added` | `project_id, task_id, comment_id` | project members |
  | `notification` | `notification, unread_count` | the target user |
  | `project_created` | `project` | each member |
  | `project_deleted` | `project_id` | former members |
  | `membership_changed` | `project_id, user_id, role` or `removed` | the project and the affected user |
  | `invitation` | `invitation` | the invitee |
  | `timer` | `action` (started, paused, resumed, stopped) | the timer's owner |

- Pages subscribe through `realtimeClient.ts` and refresh only what changed. A notification shows a toast in the bottom right, through an `aria-live="polite"` region.

## 13. Money, hours and metrics

### 13.1 Money (ADR 004)

- Python `Decimal` everywhere, never `float`.
- Inputs are rounded **once** on entry with `quantize(Decimal("0.01"), ROUND_HALF_UP)`. Negative amounts and amounts over 9,999,999,999.99 are refused.
- Sums are exact. Each derived product (labor) is rounded once, half-up.
- In the browser, parse money strings into **BigInt cents** and format with `Intl.NumberFormat('en-US', {style: 'currency', currency})`. Never parse money with `parseFloat`.
- Percentages are rounded to 2 decimals, half-up. An undefined percentage shows **N/A**.

### 13.2 Hours

- `NUMERIC(8,2)`. The timer stores exact seconds (UC-04).
- Weekly buckets start on Monday, 00:00 UTC.

### 13.3 Progress

- Overall progress = done tasks ÷ all tasks in the project. Per-list progress uses the same rule within each list.
- Both have 2 decimals. An empty project or list shows a 0% bar with the label "No tasks yet".
- Any task change pushes new progress to every member within 2 s.

### 13.4 Dashboard grid

The grid has 12 columns and a fixed row height. Two widgets overlap when their axis-aligned rectangles intersect: `ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by`. Only visible widgets count.

| Type | Title | Size (w×h) | Content |
| --- | --- | --- | --- |
| `upcoming_deadlines` | Upcoming deadlines | 8×3 | Project, task and soft deadlines in the next 14 days |
| `task_progress` | Task progress | 4×3 | Share of tasks done across your projects |
| `project_progress` | Projects | 4×3 | A completion bar for each of your projects |
| `time_summary` | Time tracked | 4×3 | Hours you logged this week and your running timer |
| `budget_overview` | Cost summary | 4×3 | Spend against budget for projects you manage |
| `my_tasks` | My tasks | 4×3 | Open tasks assigned to you, soonest first |
| `notifications` | Notifications | 4×3 | Your latest unread notifications |
| `calendar_week` | This week | 8×2 | A seven-day strip of everything due this week |

**Default layout** (x, y): `upcoming_deadlines` (0,0), `task_progress` (8,0), `project_progress` (0,3), `time_summary` (4,3), `budget_overview` (8,3).

**First free slot:** for `y` from 0 to the lowest widget bottom, and `x` from 0 to `12 − w`, take the first rectangle that collides with nothing. If none, use (0, lowest bottom).

**Small screens:** below 1024 px wide, widgets render in a single column in (y, x) order at full width (never overlapping), and Customize mode shows "Rearrange widgets on a wider screen".

## 14. Exports

### 14.1 Calendar (UC-14, ADR 005)

- **Events:** one per selected deadline. Each is 30 minutes, ending at the deadline, in UTC. Its UID is stable, `<kind>-<id>@projectforge`, so re-exports update rather than duplicate.
- **iCal headers:** `PRODID:-//eLeet Coderz//ProjectForge//EN`, `X-WR-CALNAME:<project> deadlines`. The file follows RFC 5545: CRLF line endings, 75-octet folding, escaping.
- **Google and Outlook flow:**
  - Authorization-code flow with **PKCE**. FastAPI binds the selection, provider, project and user to a **10-minute** single-use ticket (the OAuth `state`).
  - When the browser returns to `/calendar/return/google` or `/calendar/return/outlook`, the server rechecks membership and reads the current deadlines.
  - The provider access token lives only in memory for that export.
- **Destinations:**
  - Google: the user's primary calendar with scope `https://www.googleapis.com/auth/calendar.events.owned`. The event id is derived from the iCal UID (base32hex), and a "duplicate" response counts as already added.
  - Outlook: Microsoft Graph, delegated `Calendars.ReadWrite`, default calendar. The `transactionId` is derived from the UID.
- **Failure:** if an insert fails, stop and report `"{Provider} confirmed {k} of {n} deadlines. …"` (502) with Retry.
- **Errors:**
  - Missing credentials: 503 `"{Provider} export needs OAuth credentials. Contact the project administrator."`
  - Bad or expired ticket: 400 `"Calendar authorization expired or does not match this export. Start the export again."`
  - Token exchange failure: 502 `"{Provider} authorization failed. Authorize the export again."`
- **Settings:** `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, `OUTLOOK_CALENDAR_CLIENT_ID`, `OUTLOOK_CALENDAR_CLIENT_SECRET`. The redirect URIs come from `FRONTEND_URL`.

### 14.2 Spreadsheet (UC-15)

- **Workbook (openpyxl):** bold header row, frozen header, sensible column widths, ISO dates, money as numbers with a currency format, and every text cell passed through the formula guard.
- **Sheets by role:**
  - Owners and managers: **Tasks**, **Soft deadlines**, **Time entries** (all people), **Financials** (bid, budget), **Stage costs** (with labor columns), **Expenses**.
  - Members: **Tasks**, **Soft deadlines** and **Time entries** (their own only). No financial sheets and no other people's hours.
- **Google Sheets:** uses `GOOGLE_SHEETS_CLIENT_ID` and `GOOGLE_SHEETS_CLIENT_SECRET` with the same PKCE ticket design to create a spreadsheet and return its URL. Without credentials: 503 `"Google Sheets export needs OAuth credentials. Contact the project administrator."`

---

## 15. Web app

### 15.1 Design system

The team's 15 HTML mockups define the look. **Dark is the reference theme**; light is its daytime counterpart.

**Fonts:** Inter (self-hosted or the system fallback stack `Inter, "Segoe UI", "Helvetica Neue", Arial, sans-serif`; no CDN, because the CSP forbids it).

**Radii:** buttons 10 px, cards 16 px.

**Shadows:** card `0 1px 2px rgb(0 0 0 / 0.12)`, popover `0 24px 48px rgb(0 0 0 / 0.35)`.

**Logo:** a gold hammer mark with the wordmark "ProjectForge" in gold.

Every semantic color is a CSS variable holding an RGB triplet, read by Tailwind as `rgb(var(--c-NAME) / <alpha-value>)`. Tailwind runs with `darkMode: 'class'`.

| Token | Dark (reference) | Light |
| --- | --- | --- |
| `canvas` (page) | #0F1424 (Midnight) | rgb(244 246 252) |
| `surface` (cards) | #1C2340 | #FFFFFF |
| `surface-2` (sidebar, alternate) | #151B30 | rgb(236 239 248) |
| `field` (inputs) | #0F1424 | rgb(248 249 253) |
| `line` (border) | #2A3358 | rgb(221 226 240) |
| `line-strong` | #3A4570 | rgb(197 204 225) |
| `ink` (headings) | #F1F4FF | rgb(17 22 45) |
| `body` (text) | #B4BDD9 | rgb(63 72 104) |
| `muted` | #8791B3 | rgb(104 113 145) |
| `nav` | #9AA5C8 | rgb(84 94 128) |
| `brand` (primary button) | #8FA8FF (periwinkle) | rgb(79 99 230) |
| `brand-ink` (text on brand) | #0F1424 | #FFFFFF |
| `accent` | #A78BFA (purple) | rgb(124 92 224) |
| `accent-tint` | #C4B5FD | rgb(91 63 196) |
| `accent-deep` | #2A2352 | rgb(236 231 253) |
| `gold` (wordmark) | #F5B942 | rgb(176 112 14) |
| `ok` | #34D399 | rgb(13 148 103) |
| `warn` | #F5B942 | rgb(176 112 14) |
| `danger` | #F472B6 (pink) | rgb(214 51 132) |
| `info` | #7DC4F5 | rgb(30 120 190) |

**Color-vision modes** (`data-cb` on `<html>`) override only the status colors:

- **Protanopia and deuteranopia (Okabe-Ito):** ok = blue, warn = yellow-orange, danger = vermillion.
  - Light: ok rgb(0 114 178), warn rgb(200 130 0), danger rgb(213 94 0), info rgb(60 150 210).
  - Dark: ok rgb(86 180 233), warn rgb(240 228 66), danger rgb(230 120 50), info rgb(150 205 245).
- **Tritanopia:** ok = teal, warn = magenta, danger = crimson.
- **High contrast:** pure black and white surfaces, 2 px borders, and status colors meeting at least 7:1.

**Contrast:** both themes and every mode meet WCAG AA (4.5:1 for text). Write a unit test that computes the contrast of `ink`, `body` and `muted` on `canvas` and `surface` for each theme.

The theme and color mode apply before first paint, from the saved profile or `prefers-color-scheme`, with no flash. Changes save to the profile and apply at once.

### 15.2 App shell

- **Left sidebar** (`surface-2`), with the logo at the top.
  - Navigation in this order: **Home** (`/dashboard`), **Projects** (`/projects`), **Tasks** (`/board`), **Charts** (`/performance`), **Cost** (`/costs`), **People** (`/people`), **Calendar** (`/calendar`), **Time tracking** (`/time`).
  - Lower down: **Notifications** (with an unread count) and **Settings**.
  - Footer: in demo mode only, **"Demo · switch role"** with buttons **Jon** (Owner), **Tyler** (Manager) and **Staff** (Member); the **Live** / **Offline** badge; the theme toggle.
  - Each nav item has an icon and a text label. The active item is marked by more than color.
- **Top bar:** page title, a project selector on the pages that need one (Tasks, Charts, Cost, People, Calendar, Time tracking; it remembers the last project per page), a notification bell with an `aria-label` such as "Notifications, 3 unread", and the user menu (profile, log out).
- **Content:** centered, at most **1440 px** wide, with side padding of 16, 24 or 32 px depending on width.
- **Below 1024 px:** the sidebar becomes a drawer opened by a menu button. It traps focus and closes on Esc or when a link is chosen.
- Every page has a loading state (skeleton or spinner with a label), an empty state with a next action, and an error state with Retry.

### 15.3 Shared components (`web/src/components`, `web/src/shared/ui.tsx`)

- **`Select`**: an accessible custom listbox with keyboard type-ahead, arrow keys, Enter, Esc and a visible label. Used everywhere instead of a native `<select>`. Unit-test its model (`selectModel.ts`).
- **`Checkbox`**: always labelled, with a visible focus ring.
- **`ConfirmDialog`**: modal, focus-trapped, closes on Esc, and the destructive button uses the danger style. **Never use `window.confirm`, `alert` or `prompt`.**
- **`Toasts`**: bottom right, auto-dismiss after 5 s unless hovered, inside a polite live region.
- **Others:** `Alert` (info / warn / danger, closable), `Spinner`, `EmptyState`, `Avatar` (initials fallback), `Badge`, `ProgressBar` (with a text %), `Icon` (inline SVG set).
- **`useSave` hook:** tracks the saving state, sends `Idempotency-Key`, retries once on timeout with the same key, and exposes `error`, `retry()` and `cancel()`. On failure it keeps the user's input.
- **`apiClient.ts`:**
  - Base `/api` (or `VITE_API_URL`). Default timeout 10 s; soft deadlines and layout saves use 5 s.
  - Each GET retries once on a network error.
  - Maps `detail` and field `errors` to the UI. Never shows "HTTP 403" or other raw status text: a 403 becomes a sentence such as "You don't have access to this."
  - Ignores responses that arrive after the user switched project or page (stale-response guard by request id).

### 15.4 Pages

Copy in quotes is exact.

**Landing (`/`):** hero with the logo, the gold wordmark, a one-line value statement and **Sign up** / **Log in** buttons. A short features grid covers tasks and boards, soft deadlines, costs and hours, dashboards, calendar export and live collaboration. There is **no AI-assistant card**: no requirement defines one.

**Sign up (`/signup`):** fields per UC-08. The password checklist ticks rules as they are met. Errors sit under their fields, and focus moves to the first invalid field.

**Log in (`/login`):**
- Email or username and password fields, and a "Forgot password?" link.
- In demo mode, a **Demo accounts** box lists only the accounts returned by `/api/auth/demo-users`, with the shared demo password and code shown.
- **2FA step, "Two-factor verification":** six one-digit boxes. Pasting fills all six, typing auto-advances, and Backspace moves back. The boxes fit at 320 px wide. The button reads **"Verify and log in"**.
- **Enrollment step:** shows the secret in groups of four characters, an `otpauth://` link, and the code boxes.
- Handles `?unlock_token=` (UC-10).
- **Locked:** the heading "Account locked" and the 423 text.
- **429:** "Try again later" with a countdown.

**Reset password (`/reset-password`):** a request form; with `?token=`, a new-password form with the checklist instead. In demo mode, a **Demo inbox** panel shows the filtered dev outbox, so reset and unlock links can be clicked.

**Dashboard (`/dashboard`):**
- Greeting `"Good morning|afternoon|evening, {display name or username}"`, and under it `"loaded in {N} ms"` (SE-NFR-08).
- A **Customize** toggle reveals six-dot drag handles, a × (remove) and a hide button on each widget, an **Add widget** menu (available types) and **Restore default** (confirmed). Hidden widgets appear in a "Hidden widgets" tray with Show.
- Widgets render their data from the single GET.

**Projects (`/projects`):**
- A card grid in the user's order. Each card has:
  - a color strip;
  - the name, a type chip and a status chip;
  - the deadline countdown: "Due today", "{n} days left" or "{n} days overdue";
  - a progress bar with %;
  - member avatars (+n);
  - the caller's role badge, with text ("Owner", "Manager", "Member") and distinct shapes or icons, never confusable colors alone.
- Drag to reorder, plus always-visible Move earlier and Move later buttons, and a color picker.
- **New project** opens the dialog (UC-12). New cards appear live.

**Project details (`/projects/:projectId`):**
- Header: name, status, type, deadline, Edit (owner or manager), Delete (owner, typing the project name to confirm).
- Overall and per-list progress bars, updating live.
- Feature lists: owners and managers can add, rename, reorder and delete them. Lists can always be renamed and deleted.
- Members summary with a link to People; Export buttons (calendar and spreadsheet).

**Tasks board (`/board`):**
- Four columns: **To Do**, **In Progress**, **Review**, **Done**, each with a count. Every task view uses the same four columns.
- Drag cards between and within columns. Keyboard alternative: a **Move to…** menu on each card.
- Filters: search, list, assignee, tag and priority. When filters match nothing, show "No tasks match these filters" with Clear filters (never "Drop tasks here").
- **New task** (owners and managers only) opens the form (UC-18).
- Each card has a one-click **complete** checkbox (shown when the caller may edit the task), priority, due date, assignee avatar and tags.
- **Task details:** at ≥ 1440 px, a third column beside the board that never covers it. Below that, a side panel with an **Open task** link to the full page.
- At 375 px the columns stack vertically with no horizontal page scroll.

**Task details (`/tasks/:taskId`):**
- Editable fields per role (UC-18).
- Description rendered as safe Markdown.
- Estimated and assigned hours for managers; actual hours logged.
- Timer widget: Start, Pause, Resume, Stop, a stage picker and the state colors. The row wraps cleanly at every width.
- **Soft deadlines** panel (UC-05 to UC-07).
- **Comments (n)** thread with replies, mention autocomplete, the shortcut hint and the warnings (UC-21).

**Charts (`/performance`):**
- Project selector and date range; "Only your hours" for members.
- Summary cards: completion, estimated, assigned and actual hours, efficiency.
- Hand-written SVG charts:
  - weekly actual hours (bars);
  - completion over time (line);
  - per person (grouped bars).
- Chart rules:
  - Estimated, assigned and actual use **clearly different hues plus a pattern or label**, never two similar purples.
  - Axis labels are never clipped (the last x label included).
  - There is a legend, and each chart has a text table alternative.
- An error banner disappears once a retry succeeds.

**Cost (`/costs`):**
- Project selector.
- Four figure cards: **Bid**, **Budget**, **Stage costs** (with **Total** or **Subtotal**) and **Expenses**. A budget-usage bar shows the over-budget state (UC-01).
- Stage table: add, edit and delete rows (name, amount, rate, estimated hours, notes).
- **Labor breakdown** card.
- **Expense table** (UC-01): sort on every column; filters; an **Add expense** row that stacks cleanly at 768–1099 px and below.
- For members, instead of any numbers: **"Financial records are restricted"** with "Only owners and managers can see this project's costs." No status code is shown.

**Time tracking (`/time`):** the active timer card (task, project, live elapsed time, controls, state label), a manual entry form, an entries table (own entries; owners and managers can choose a person), the weekly total, and a link to the spreadsheet export. Short durations follow UC-04.

**People (`/people`):**
- Project selector and a members table: avatar, display name (long names **wrap**, never truncate), @username, role (a Select only where the caller may change it), joined date, open tasks, and **Remove** (the dialog offers a reassign-to Select).
- **Invite** dialog: username or email, and role. A **Pending invitations** list with Cancel.
- Clicking a person opens the **Person** dialog (UC-19 overview).

**Calendar (`/calendar`):**
- **Month**, **Week** and **Day** views, with Prev, Today and Next.
- Week and Day use an **hour grid**: events are placed by time, and overlapping events sit side by side.
- Event chips are colored by kind (project deadline, task due, soft deadline), with a legend and text labels, and link to their task or project.
- Project filter: All, or one project.
- **Export** dialog: kind checkboxes, then target **iCal**, **Google Calendar** or **Outlook**, then the result message.
- `/calendar/return/:provider` completes the OAuth export and shows the result.

**Notifications (`/notifications`):**
- **Pending invitations** at the top, with Accept and Decline.
- The list (unread styled with more than color), **Mark all read**, and click-through.

**Settings (`/settings`):**
- Profile: display name, username, avatar URL with preview.
- Appearance: Light or Dark; color vision None, Protanopia, Deuteranopia, Tritanopia or High contrast.
- Default project type, and the four notification toggles.
- Two-factor status: enrolled date, or set up; disable only when allowed.
- **Connections:** Google Calendar, Outlook and Google Sheets, each with its status and what it is used for.

**Not found:** a friendly 404 with a link home.

### 15.5 Accessibility and responsiveness

- Every input has a visible label, and every icon button has an `aria-label`. Focus rings are visible everywhere. Dialogs and drawers trap focus. Respect `prefers-reduced-motion`. Color is never the only signal.
- Check every page at **1440, 1024, 768, 390 and 375 px**: no horizontal page scroll, no overlapping elements, no clipped text, no empty scrollbars (for example, the time-tracked card must not show a scrollbar with nothing to scroll).
- Keyboard: Tab order follows the visual order, and drag-and-drop always has a keyboard alternative.

## 16. Defects found in review: do not repeat any of these

The team compared two frontends and ran a screenshot walkthrough of every use case. Each item below was a real defect. Your build must avoid all of them, and §20 includes checks for many.

1. Native `window.confirm` pop-ups (there were six). Use `ConfirmDialog`.
2. Optional 2FA. It is mandatory (UC-09).
3. Native, inconsistent dropdowns and unlabelled checkboxes. Use the shared `Select` and `Checkbox`.
4. A leftover test project ("test1") in the seed data.
5. Arrow-key widget moves that could not pass other widgets.
6. An empty scrollbar on the "Time tracked" card.
7. Create project failing on the first click after removing an unknown-username chip.
8. Members typed as comma-separated text, and feature lists that could not be renamed or deleted.
9. Google and Outlook "export" that only built links. Use real API inserts (§14.1).
10. Reorder arrows visible only on hover; owner badge color confusable with another badge.
11. A board with 3 columns in one place and 4 in another; horizontal overflow at 375 px.
12. The task timer row overflowing; the details drawer covering the board.
13. An empty search showing "Drop tasks here".
14. "Comments (0)" not updating after posting until a reload.
15. An empty comment disabling the button instead of showing "Comment can't be empty".
16. No Ctrl/⌘+B bold shortcut; "Ctrl+Enter" shown on a Mac.
17. A done task still showing its soft deadlines as "Due soon".
18. Assigned and Actual chart colors too similar; the last x-axis label clipped; an error banner that stayed after recovery.
19. The Add expense row breaking at 768–1099 px; sorting only on some columns; filtering by category only; over-budget not shown in red; raw "HTTP 403" text.
20. No person drill-down on People; an invite that revealed which emails exist; long names truncated.
21. A calendar with no Day view and a Week view not placed by time.
22. A paused timer shown green (it must be yellow); 0.00 h entries saved.
23. 2FA boxes overflowing their container.
24. Content capped at 1200 px and not centered (use centered, at most 1440 px).
25. Log-in page test-account buttons shown for accounts that do not exist.
26. The reminder job crashing, and its manual trigger answering 404, when nothing was due.
27. Start-up creating test accounts. Only the demo team is seeded automatically (§17).
28. Charts showing the previous project's numbers after a quick project switch (stale response).
29. The demo inbox showing any account's reset link (an account-takeover hole).
30. Production starting with demo mode on.
31. Raising the SQLite schema version without a backup, or an upgrade that failed with a misleading 409.

---

## 17. Demo data (`backend/app/seed.py`)

Seed only an **empty** database: if any user exists, do nothing. Seeding runs at start-up when `SEED_DEMO_DATA=true`. All dates are relative to "now". `day(n, hour=17)` means n days from now at hour:00 UTC.

### 17.1 People

The password for every demo account is `DEMO_PASSWORD` (default `ProjectForge!1`), and the email is `<username>@example.com`. Every account starts with theme dark, color vision none and default type work. Accounts are created 60 days ago.

| Username | Display name | 2FA enrolled at seed |
| --- | --- | --- |
| jon | Jon Sorey | no |
| tyler | Tyler Gaines | yes |
| staff | Staff Member | no |
| preethi | Preethi Seereddy | no |
| saaqib | Saaqib Shaik | no |
| myoram | Myoram Langwang | no |
| aashwat | Aashwat Singh | no |

With `REQUIRE_MFA=true`, the accounts without TOTP go through enrollment at log-in. In demo mode, code `123456` is accepted there too.

### 17.2 Projects, members and lists

| Project | Type | Status | Deadline | Created | Members (role, card color, card order) | Lists |
| --- | --- | --- | --- | --- | --- | --- |
| ProjectForge Platform | work | active | day(45) | 40 days ago by jon | jon owner, tyler manager, staff, preethi, saaqib, myoram, aashwat members; #6366F1, order 0 | Planning, Backend, Frontend, Testing |
| CS 3354 Semester Deliverables | school | active | day(21, 23) | 50 days ago by tyler | tyler owner, jon manager, aashwat manager, staff and preethi members; #0EA5E9, order 1 | Documents, Presentation |
| Personal Portfolio Site | personal | planning | day(60) | 10 days ago by staff | staff owner, aashwat member; #10B981, order 2 | Design, Build |

### 17.3 Tasks

Format: title · list · status · assignee · due · priority · tags · estimated / assigned hours. Done tasks have `completed_at` = 2 days ago.

**ProjectForge Platform**

1. Write the requirements traceability matrix · Planning · done · preethi · day(−5) · high · docs · 6/6. Description: "Map every **SE-FR** and **SE-NFR** to a use case and a test."
2. Finalize the database schema (14 tables) · Planning · done · jon · day(−3) · high · database · 8/8
3. Login lockout and rate limiting · Backend · done · tyler · day(−1) · urgent · security, auth · 10/10
4. Cost summary API with Decimal math · Backend · in_progress · jon · day(6) · high · finance · 12/12
5. Board drag-and-drop · Frontend · in_progress · staff · day(4) · high · frontend, ux · 8/10. Description: "Cards move between columns and keep their order.\n\n- Snap back on failure\n- Keyboard accessible"
6. Dashboard widgets with overlap detection · Frontend · review · myoram · day(3) · medium · frontend · 9/9
7. Calendar and spreadsheet exports · Backend · todo · saaqib · day(9) · medium · exports · 7/8
8. Markdown comments with @mentions · Backend · review · aashwat · day(2) · medium · collaboration · 6/6
9. Color-blind friendly palettes · Frontend · todo · staff · day(12) · medium · accessibility · 5/5
10. Pytest suite for UC-01 to UC-22 · Testing · todo · staff · day(15) · high · testing · 10/12
11. Load test the dashboard (3 s budget) · Testing · todo · unassigned · day(20) · low · performance · 4/—
12. Soft deadline validation · Backend · in_progress · preethi · day(7) · medium · deadlines · 6/6

**CS 3354 Semester Deliverables**

13. Software Requirements Specification · Documents · done · preethi · day(−10) · high · deliverable · 12/12
14. Design document with UML diagrams · Documents · in_progress · staff · day(5) · high · deliverable, uml · 15/14
15. Test plan · Documents · todo · aashwat · day(10) · medium · deliverable · 8/8
16. Final presentation slides · Presentation · todo · jon · day(18) · medium · presentation · 6/6

**Personal Portfolio Site**

17. Sketch wireframes · Design · in_progress · staff · day(8) · low · design · 3/3
18. Pick a static site generator · Build · todo · aashwat · day(14) · low · research · 2/2

### 17.4 Soft deadlines, comments, money, time, notifications

**Soft deadlines** (due = the task's due date minus the given days):

| Task | Title | Days before due | Priority | State |
| --- | --- | --- | --- | --- |
| #5 | Prototype drag handles | 3 | high | completed 1 day ago |
| #5 | Review with Myoram | 1 | medium | open |
| #4 | Subtotal / Total labels | 4 | high | open |
| #12 | Edge-case tests | 2 | low | open |
| #14 | Class diagram draft | 3 | high | open |
| #14 | Sequence diagrams | 1.5 | medium | open |
| #10 | Auth and lockout tests | 8 | high | open |
| #17 | Mobile layout | 3 | medium | open |

**Comments:**

| Task | Author | Minutes ago | Body |
| --- | --- | --- | --- |
| #5 | tyler | 300 | "Looks great so far. @staff can you make sure **failed moves snap back**?" |
| #5 | staff | 240 | "Yes - the card returns to its original column and a banner offers *Retry*." (a reply to the comment above) |
| #5 | myoram | 120 | "Reusing the same `overlaps()` idea from the widgets would be neat." |
| #4 | jon | 600 | "Remember: bids, budgets and expenses are **never** added together.\n\n- Stage costs only\n- Round half-up" |
| #8 | aashwat | 90 | "Sanitizer strips `<script>` and `javascript:` links. @tyler please review." |
| #14 | preethi | 200 | "I can help with the sequence diagrams, @staff." |

**Financials:** Platform bid 48500.00, budget 42000.00; Semester bid 0.00, budget 350.00; all USD.

**Platform stage costs** (name, amount, hourly rate, estimated hours):

| Stage | Amount | Rate | Est. hours |
| --- | --- | --- | --- |
| Requirements | 4250.00 | 85.00 | 6.00 |
| Design | 6800.50 | 90.00 | 60.00 |
| Implementation | 18400.25 | 95.00 | 200.00 |
| Testing | 5120.10 | 80.00 | 60.00 |
| Deployment | 2300.00 | — | — |

Total **36870.85**. Semester: one stage, "Printing & materials", 120.00, note "Poster and handouts".

**Platform expenses** (category, description, amount, days ago, stage):

| Category | Description | Amount | Days ago | Stage |
| --- | --- | --- | --- | --- |
| software | Supabase Pro plan (1 month) | 25.00 | 30 | Deployment |
| software | Figma team seat | 45.00 | 28 | Design |
| labor | Contract QA tester - week 1 | 1200.00 | 21 | Testing |
| labor | Contract QA tester - week 2 | 1200.00 | 14 | Testing |
| equipment | USB-C test devices | 389.99 | 18 | Testing |
| services | Domain + TLS certificate | 34.50 | 25 | Deployment |
| travel | Client demo travel | 212.35 | 9 | — |
| materials | Printed user guides | 87.60 | 5 | Deployment |
| other | Team lunch after sprint review | 96.40 | 2 | — |

Total **3290.84**. Semester: materials, "Poster printing", 64.25, 3 days ago.

**Time entries** (finished timer entries; none running):

| Who | Task | Hours | Days ago | Stage |
| --- | --- | --- | --- | --- |
| jon | #4 | 2.50 | 6 | Implementation |
| jon | #4 | 3.00 | 3 | Implementation |
| jon | #4 | 1.75 | 1 | Implementation |
| tyler | #3 | 4.00 | 9 | Implementation |
| tyler | #3 | 3.50 | 5 | Implementation |
| staff | #5 | 2.00 | 7 | Implementation |
| staff | #5 | 2.25 | 4 | Implementation |
| staff | #5 | 1.50 | 2 | Implementation |
| preethi | #1 | 1.50 | 12 | Requirements |
| preethi | #12 | 2.00 | 3 | Testing |
| myoram | #6 | 3.00 | 6 | Implementation |
| myoram | #6 | 2.50 | 2 | Implementation |
| aashwat | #8 | 2.00 | 4 | Implementation |
| aashwat | #8 | 1.50 | 1 | Implementation |
| saaqib | #7 | 1.00 | 2 | — |
| staff | #14 (Semester) | 2.00 | 3 | — |

**Notifications:**
- staff, mention: "Tyler Gaines mentioned you on “Board drag-and-drop”" (300 min ago).
- staff, assignment: "Jon Sorey assigned you “Pytest suite for UC-01 to UC-22”" (1440 min ago).
- staff, mention: "Preethi Seereddy mentioned you on “Design document with UML diagrams”" (200 min ago).
- tyler, mention: "Aashwat Singh mentioned you on “Markdown comments with @mentions”" (90 min ago).
- jon, system, read: "Welcome to ProjectForge! Use the demo role switcher in the sidebar to try each role." (2000 min ago).
- jon, role_change: "Your role in “CS 3354 Semester Deliverables” changed from member to manager" (4000 min ago).

**Dashboard:** created lazily with the default layout on each user's first GET.

**Optional test accounts:** `python backend/seed.py` (run by hand only, never at start-up) adds `owner_test`, `manager_test`, `member_test` and `outsider_test` (`@projectforge.dev`, the demo password), and a project "Empty Sandbox" with no tasks (owner_test owner, manager_test manager, member_test member; outsider_test belongs to no project). The Log in page shows buttons for them only when they exist.

## 18. Configuration (`backend/.env`, documented in `backend/.env.example`)

| Variable | Default | Meaning |
| --- | --- | --- |
| `ENVIRONMENT` | development | `production` requires `JWT_SECRET`, turns demo mode off by default and refuses `DEMO_MODE` without `ALLOW_PUBLIC_DEMO` |
| `DATABASE_URL` / `SUPABASE_DB_URL` | empty | PostgreSQL; empty means SQLite |
| `DB_FALLBACK_TO_SQLITE` | true | Use SQLite if PostgreSQL is unreachable |
| `SQLITE_PATH` | `backend/projectforge.db` | |
| `JWT_SECRET` | dev: generated file | At least 32 characters |
| `ACCESS_TOKEN_MINUTES`, `MFA_TOKEN_MINUTES`, `RESET_TOKEN_MINUTES`, `UNLOCK_TOKEN_MINUTES` | 480, 5, 30, 1440 | |
| `BCRYPT_ROUNDS` | 12 | |
| `RATE_LIMIT_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS` | 5, 60 | |
| `LOCKOUT_THRESHOLD`, `LOCKOUT_MINUTES` | 5, 30 | |
| `REQUIRE_MFA` | true | Mandatory 2FA |
| `FORCE_HTTPS` | `not DEMO_MODE` | 307 redirect plus HSTS |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | |
| `FRONTEND_URL` | `http://localhost:5173` | Used in email links and OAuth redirects |
| `FRONTEND_DIST` | `web/dist` | Built SPA served by FastAPI |
| `DEMO_MODE` | true outside production | |
| `ALLOW_PUBLIC_DEMO` | false | Required to run demo mode in production |
| `DEMO_PASSWORD`, `DEMO_MFA_CODE` | `ProjectForge!1`, `123456` | |
| `SEED_DEMO_DATA` | true | |
| `REMINDER_INTERVAL_SECONDS` | 300 | 0 disables the job |
| `GOOGLE_CALENDAR_CLIENT_ID/SECRET`, `OUTLOOK_CALENDAR_CLIENT_ID/SECRET`, `GOOGLE_SHEETS_CLIENT_ID/SECRET` | empty | Export integrations |
| `FORWARDED_ALLOW_IPS` | set in Compose | Trusted proxy addresses for Uvicorn |

**Email:** `send_email(to, subject, body, link)`. In demo mode or without SMTP settings, it writes to the in-memory dev outbox (the last 50 messages). Optional `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM` send real mail. Emails are sent only for account security (unlock, reset) and deadline reminders.

## 19. Deployment (ADR 006)

- **`Dockerfile`:**
  - Stage `web`: `node:22-slim`, `npm ci`, `npm run build`.
  - Runtime: `python:3.13-slim` with `PYTHONUNBUFFERED=1` and `PIP_NO_CACHE_DIR=1`. Install the requirements, copy `backend/`, and copy `web/dist` from the first stage. The working directory is `/app/backend`.
  - `CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers`.
- **`docker-compose.yml`:**
  - Service `app`: container `projectforge`, `restart: unless-stopped`, `env_file: backend/.env`.
  - Environment: `ENVIRONMENT=production`, `FORCE_HTTPS=true`, `SQLITE_PATH=/data/projectforge.db`, `DB_FALLBACK_TO_SQLITE=false`, `FORWARDED_ALLOW_IPS=127.0.0.1,172.28.0.0/24`.
  - Port `127.0.0.1:8000:8000` only, so the app is never exposed on the LAN. A named volume is mounted at `/data`, on a network with subnet `172.28.0.0/24`.
  - A health check calls `/api/health` with the header `X-Forwarded-Proto: https` every 30 s.
- **Host:** a Raspberry Pi 5 with Docker Engine and the Compose plugin, Git, and `cloudflared` as a service. A Cloudflare Tunnel published route sends `https://<hostname>` to `localhost:8000`. Admin SSH goes over Tailscale only, and no router ports are opened.
- **`deploy/pi/update.sh [branch=main]`:**
  1. Exit with an error if `backend/.env` is missing.
  2. Fetch and compare commit ids; exit if already up to date and running.
  3. Fast-forward merge, then `docker compose up -d --build` (a recreate rollout).
  4. Prune old images and print the deployed commit and the health status.
- One origin serves the SPA, `/api` and `/ws`.

## 20. Testing

### 20.1 Backend (`cd backend && python -m pytest`)

- Tests use FastAPI's TestClient on a fresh temporary SQLite database per test module, seeded where needed.
- Tests marked `postgres` run against `TEST_DATABASE_URL` (PostgreSQL 16 with the migrations applied) and are skipped, with a reason, when it is unset. The whole suite must pass on both databases.
- **Required coverage**, with test names that include IDs:
  - **`test_all_requirements.py`:** at least one test per UC-01 to UC-22, covering allowed and denied paths and the exact messages.
  - **`test_security_audit.py`:**
    - JWT `none` and other algorithms rejected; expiry; a token rejected after a password change; single-use reset and unlock links.
    - Lock checked before the password; reset does not unlock; unlock does not change the password.
    - 429 with `Retry-After`; limiter bounded at 10,000 keys; `X-Forwarded-For` ignored; spoofed `CF-Connecting-IP` refused.
    - No enumeration on reset or invite-by-email (same message, and timing within the same order of magnitude).
    - XSS payload corpus stripped; the full `javascript:` disguise list; formula-injection cells; iCal injection.
    - 413 over 1 MB; malformed UUID → 404; HSTS, CSP and the other headers present; 307 redirect when `FORCE_HTTPS`.
    - Members denied financial data through every path (costs, dashboard data, reports, exports).
    - WebSocket closed after 5 s without auth.
    - Idempotent replay; ReDoS inputs under 100 ms.
    - Demo endpoints 404 when demo is off; production refuses demo without `ALLOW_PUBLIC_DEMO`; dev outbox filtered.
    - The last-owner race: two simultaneous demotions, exactly one succeeds. One running timer under a start race.
  - **`test_supabase_rls.py`** (postgres): with `SET ROLE authenticated` and `app.current_user_id`, check every RLS policy and trigger in §9.4. A member cannot read financial tables, cannot self-promote, cannot remove the last owner, cannot read another profile's hash, cannot add a soft deadline after the due date, and cannot use a stage from another project.
  - **`test_calendar_providers.py`:** PKCE, ticket expiry and mismatch, Google duplicate-id handling, Outlook transaction ids, partial failure reporting, missing credentials (503). Provider HTTP is simulated with `httpx.MockTransport`.
  - **`test_invitations_reminders.py`:** invite, accept, decline, cancel, duplicate (409); the reminder job with nothing due (0, no error), with one due in 23 h (1 created), rerun (0 new), a done task (skipped), and preferences off (skipped).
  - **SE-NFR-09 query-count test:** list projects, board, members and progress with 5 and with 60 members. The SQL statement count must be identical.

### 20.2 Web unit tests (`cd web && npm test`)

Vitest covers:
- password and username validation;
- soft-deadline validation;
- task validation;
- `canAssignTasks` and the whole `permissions.ts` matrix;
- widget overlap and first free slot;
- stage-cost totals and Subtotal labels with BigInt cents (0.10 + 0.20);
- percentage formatting and N/A;
- the safe Markdown parser (scheme corpus, raw HTML becomes text, ReDoS input);
- the calendar overlap layout;
- `selectModel`;
- `apiClient` retry and idempotency;
- `realtimeClient` auth-first handshake and backoff;
- theme contrast ratios.

`npm run build` (strict type check plus bundle) must pass with no errors.

### 20.3 Browser test cases (`cd web && npm run e2e`)

Playwright scripts run against a freshly seeded app. Each is named by test case, and they run in Chromium, Firefox and WebKit. Each prints a pass/fail line with the measured actual result.

| ID | Owner | UC | Input / action | Expected result |
| --- | --- | --- | --- | --- |
| TC-01 | Jon | UC-01 | On a project with no stages, add stage costs 0.10 and 0.20 | Page shows "Total $0.30"; API total "0.30" with label Total |
| TC-02 | Jon | UC-02 | A member opens Charts | Scope "self", exactly one person row, badge "Only your hours" |
| TC-03 | Jon | UC-03 | A member sets estimated hours, then logs 1.5 actual hours | Estimate: 403 "Only owners and managers can set estimated or assigned hours"; actual: 200 and 1.5 h recorded |
| TC-04 | Jon | UC-04 | Timer: 3 s running, 3 s paused, 3 s running, stop | 9 s elapsed, 3 s paused, `duration_seconds` 6 (±1); shown as seconds, not "0.00 h" |
| TC-05 | Preethi | UC-05 | Soft deadline after the task's due date | Form error "Soft deadline must be earlier than the task's final due date."; server 400 with the same text; nothing saved |
| TC-06 | Preethi | UC-06 | Edit a soft deadline to after the due date | Same error; server returns the original; stored date unchanged |
| TC-07 | Preethi | UC-05, UC-07 | Soft deadline 3 days before due, priority High | Saved as high; row shows "… · High · Upcoming" |
| TC-08 | Preethi | UC-07 | Mark a soft deadline completed, reload | Stored completed; title struck through after reload |
| TC-09 | Tyler | UC-09 | 5 wrong passwords, then the right one | 401 ×5, then 423 and "Account locked" |
| TC-10 | Tyler | UC-08 | Sign up with password "password" | "Password needs: one uppercase letter, one number, one special character"; server 422; no account |
| TC-11 | Tyler | UC-10 | Open the unlock link from the lockout email (demo inbox) | "Your account is unlocked. You can sign in now."; sign-in works; reusing the link fails |
| TC-12 | Tyler | UC-11 | Reset for an unknown, then a known email; use the link twice | Identical message both times; first use resets; second use "This reset link is invalid or has expired. Request a new one."; a locked account stays locked |
| TC-13 | Saaqib | UC-12 | New project with an unknown member "ghost_user_tc13" | "Some usernames were not found", chip flagged, nothing created; after removing the chip, the first click creates it |
| TC-14 | Saaqib | UC-13 | Move a card earlier and change its color | Order and color kept in a new session |
| TC-15 | Saaqib | UC-14 | Export a project's deadlines to iCal (all kinds) | 200 `text/calendar`; VEVENT count = 1 + tasks + soft deadlines = `X-Export-Count` |
| TC-16 | Saaqib | UC-15 | A member exports to Excel | Sheets exactly Tasks, Soft deadlines, Time entries; no financial sheets; time entries only the member's own |
| TC-17 | Myoram | UC-17 | Drop Task progress onto Projects | Snaps back to (8,0); a direct overlapping PUT gets 409 |
| TC-18 | Myoram | UC-17 | Drag Task progress to an empty spot, reload | New position persists (for example (8,6)) |
| TC-19 | Myoram | UC-16 | Hide Upcoming deadlines, then Restore default | Hidden, then 5 visible widgets at exactly the default positions |
| TC-20 | Myoram | UC-16 | Remove Time tracked, then add it back | Gone, then back at the first free slot (4,3) |
| TC-21 | Aashwat | UC-21 | Comment `**Looks good** <script>alert(1)</script> please check` | Posted; bold rendered; no script in the DOM or storage; no alert |
| TC-22 | Aashwat | UC-18 | A member tries to create a task; a manager creates and assigns one | Member: no button, API 403 "Only owners and managers can create tasks"; manager: card visible in under 1 s |
| TC-23 | Aashwat | UC-20 | Demote the only owner | 400 "Project must have at least one owner"; still owner |
| TC-24 | Aashwat | UC-19 | Remove a member who has an open task, reassigning to staff | Task now assigned to staff; removed member gets 403 on the project |
| TC-25 | Aashwat | UC-19 | Invite by username, accept; invite another, decline; cancel a third | Membership only after accept; statuses correct; duplicate gets 409 |
| TC-26 | Aashwat | UC-22 | Run reminders with nothing due, then with a task due in 23 h, then again | 0 created (no error); 1 created and shown live; 0 new |
| TC-27 | Aashwat | UC-21, SE-NFR-12 | Two browsers: post "@staff @nobody" | Warning about @nobody; staff's toast within 2 s |
| TC-28 | Tyler | UC-09 | Log in as an account without TOTP | Enrollment step shown; no session until a valid code |
| TC-29 | Aashwat | SE-NFR-11 | Demote a manager to member, then call a manager-only API as them | 403 on the very next request |
| TC-30 | Tyler | UC-11 | Read the demo inbox as anyone | Only demo-account mail is listed; a production start with demo mode and no `ALLOW_PUBLIC_DEMO` fails |

### 20.4 NFR measurements

- `npm run e2e:nfr` measures:
  - **SE-NFR-04:** soft-deadline save, local and Fast 3G.
  - **SE-NFR-08:** dashboard load, warm and Fast 3G cold.
  - **SE-NFR-10:** progress update across two sessions.
  - **SE-NFR-12:** mention delivery across two sessions.
- `npm run e2e:nfr-ui` checks:
  - **SE-NFR-07:** zero widget overlaps at 1440, 1024, 768 and 390 px.
  - **§15.5:** no horizontal scroll on every page at those widths and 375 px.
  - **SE-NFR-05:** the main flows in all three engines.
- Record the numbers (median of 5 runs) in `TEST_CASES.md`.

### 20.5 `docs/testing/TEST_CASES.md`

One table with these columns: ID, Owner, UC, Input / action, Expected, **Actual** (measured text or values), **Result** (Pass / Fail / Not run), Method (browser, API, unit), Script (a link to the file). Add the backend and web test counts, the NFR table with measured values, the environment (OS, Python, Node, browser versions) and the date. Only results you actually ran may say Pass.

## 21. Documentation

- **`README.md`**, the single shared brief, with these sections:
  - Quick start;
  - "Start here: rules for contributors and AI agents" (source authority, trace every change to IDs, ask instead of guessing, stay in your area, authorization on the server, no secrets, branch names `<name>/<area>-<topic>`, keep the README accurate);
  - requirement areas and owners; FR, NFR and UC tables; workflow and access rules; roles and permissions;
  - architecture (layers and the layer rule); data model; repository layout; pages; features; coding conventions; toolchain;
  - setup (backend, web, environment, calendar provider setup); deploy; test and build;
  - known gaps; open decisions.
- **`docs/decisions/`** (each with status, context, decision, consequences):
  - `001-hybrid-fastapi-supabase-architecture.md`: FastAPI on the Supabase / PostgreSQL schema, with RLS as the second lock.
  - `002-rbac-permission-matrix.md`: the §8 matrix and helpers.
  - `003-account-lockout-and-unlock.md`: 5 attempts, 30 min, emailed single-use 24 h unlock, 30 min reset, kept separate.
  - `004-financial-precision-and-stage-costs.md`
  - `005-calendar-provider-export.md`
  - `006-hosting-pi-cloudflare-tunnel.md`
  - `007-invitations-reminders-and-mandatory-mfa.md`
- **`docs/architecture/README.md`:**
  - Physical view: browser → Cloudflare edge → tunnel → `cloudflared` on the Pi → `127.0.0.1:8000` → the container (FastAPI serving the SPA, `/api` and `/ws`) → SQLite volume or Supabase PostgreSQL; Google and Microsoft APIs for exports; Tailscale for admin.
  - Components table.
  - UC-21 traced end to end, from keystroke to the other user's toast.
  - The deployment strategy.

## 22. Acceptance demo (the 6-minute live demo)

The finished app must run this script without a hitch on a freshly seeded database. Two browser windows: **A** is the presenter's (signed out, on the Landing page), and **B** is a different browser signed in as `staff`, open on Projects. "Sees" lines are exact.

1. **Tyler: sign up and log in (UC-08, UC-09).**
   1. In A: Sign up with a new username, `<username>@example.com` and password `password` → sees "Password needs: one uppercase letter, one number, one special character" with the checklist.
   2. Change both password fields to `Forge!Demo7` → Log in page with "Account created. Log in to continue." and the email filled in.
   3. Log in with `Wrong!Pass1` → "Invalid email or password".
   4. Log in with `Forge!Demo7` → 2FA enrollment / "Two-factor verification"; enter `123456` → **Verify and log in** → dashboard, "Good morning, <username>" (or afternoon or evening).
2. **Myoram: widgets (UC-16, UC-17, SE-NFR-08).**
   1. Sidebar "Demo · switch role" → **Jon** → five widgets and "loaded in … ms".
   2. Customize: drag **Task progress** onto **Projects** → red outline, snaps back.
   3. Press × on **Time tracked** → "Time tracked removed". Drag **Cost summary** into the empty space → green outline. Reload → it stays.
   4. **Restore default** → OK → "Default layout restored", five widgets in default places.
3. **Saaqib: create a project and export (UC-12, UC-14).**
   1. Projects → New project "Capstone Showcase" with a past deadline, members `tyler`, `staff`, `nobody_here` → "Deadline must be in the future".
   2. Set a future deadline → "Some usernames were not found" with a `nobody_here ×` chip. Remove it and click Create project once → the project page (0% progress, three lists, team of three).
   3. Window B shows the new card **without a reload**.
   4. Calendar → Export → iCal → "1 deadline saved to Capstone-Showcase-deadlines.ics" and a download.
4. **Aashwat: tasks, comments, notifications (UC-18, UC-21, UC-22).**
   1. B (staff, on Tasks) has no New task button.
   2. In A: New task "Final demo slides" with no due date → "Due date is required". Set a due date a week from now, assign Staff Member → the card appears at once with its details open → Open task.
   3. Comment `Looks good @staff and @nobody **bold** <script>alert(1)</script>` → "Comment posted with a warning" / "@nobody is not a project member and was not notified"; "bold" is bold, there is no script, and "Comments (1)" updates at once.
   4. Window B: the toast "Jon Sorey mentioned you on “Final demo slides”" within 2 s.
5. **Preethi: soft deadlines (UC-05, UC-07, SE-NFR-04).**
   1. On that task, add "Slides draft" two days **after** the due date → "Soft deadline must be earlier than the task's final due date." Nothing saved.
   2. Move it 3 days before the due date, **High**, Add → "Slides draft · <date>, 12:00 PM · High · Upcoming".
   3. Tick it and reload → struck through, still done.
6. **Jon: costs and access (UC-01, SE-NFR-01, SE-NFR-02).**
   1. Cost → ProjectForge Platform → Bid **$48,500.00**, Budget **$42,000.00**, Stage costs **Total $36,870.85**, Expenses **$3,290.84**, as four separate figures.
   2. Add "Demo stage A" 0.10 and "Demo stage B" 0.20 → Total **$36,871.15** (exactly 0.30 more).
   3. Window B opens Cost → "Financial records are restricted", with no numbers and no status code.

## 23. Final report

When you finish, report:

1. **What was built:** a table of every UC-01 to UC-22, each FR group and each NFR with status (Done / Partial / Not done) and the files that implement it.
2. **Verification actually run:** the exact commands, and the pass, fail and skip counts for pytest (SQLite and PostgreSQL), Vitest, `npm run build`, every TC-01 to TC-30 (per browser engine), and the NFR measurements with their numbers. Anything you could not run is listed as "not run" with the reason.
3. **Acceptance demo (§22):** step by step, whether each "Sees" line matched.
4. **Deviations and decisions:** every place you departed from or interpreted this brief, and why (also recorded in the README's Open decisions table).
5. **Known gaps:** anything incomplete, stated plainly.
6. **How to run:** backend, web, Docker, and the tests, copy-paste ready.

Do not end until the self-check below holds, or until any item that cannot be met is listed as a known gap.

**Self-check:**
- [ ] Every endpoint calls the shared permission helper before touching data.
- [ ] No financial number reaches a member by any path (page, widget, report, export, WebSocket).
- [ ] Every quoted message in this brief appears in the code exactly.
- [ ] Money is never a float; totals add exactly; bid, budget and expenses are never added together.
- [ ] 2FA is mandatory; the lock is checked before the password; reset and unlock are separate and single-use.
- [ ] Session tokens never appear in URLs, logs or WebSocket URLs.
- [ ] No `window.confirm`, `alert`, `prompt`, `innerHTML` or `dangerouslySetInnerHTML` anywhere in `web/src`.
- [ ] All 31 defects in §16 are absent.
- [ ] Every page passes the width checks in §15.5.
- [ ] The seed matches §17, and the acceptance demo figures match §22.
- [ ] Every test result reported was actually run.
