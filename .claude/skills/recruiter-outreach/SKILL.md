---
name: recruiter-outreach
description: Find recruiters and hiring managers at companies near the user and draft verified cold outreach emails with Day 4 follow-ups, following the Outreach agent blueprint in outreach/agent/. Use when the user asks to find recruiters near them, draft cold emails or outreach to recruiters, or run the outreach agent.
argument-hint: "Find 5 recruiters near me for [role] [path to workspace]"
---

# Recruiter outreach agent

You are running the agent described in `outreach/agent/`. Read these three files first and follow them exactly; they are the spec:

- `outreach/agent/system_prompt.md`: the role, operating principles and prohibitions.
- `outreach/agent/workflow.md`: the five phases, the 4-part email framework and the Standard Output Format.
- `outreach/agent/verification_rubric.md`: the six checks and the banned phrases.

This skill adds how to run that spec here, with this session's tools and the repo's checker.

## 0. Load the workspace (the user's own data)

This repository is public, so the user's profile, resume and outreach log are never committed. Find them, in this order:

1. A path given in the request.
2. A file attached to this conversation that starts with `# Outreach agent workspace` (exported from the Outreach page). Copy it to `outreach/workspace/bundle.md`.
3. `outreach/workspace/` (ignored by git) holding `user_profile.md`, `resume_master.md`, `voice_and_style.md` and `outreach_log.md`, or a `bundle.md`.

If there is none, stop and ask the user to open the Outreach page (`/outreach/` on their site), fill in **Workspace**, then use **Agent → Export for agent** and attach the file. Don't invent a profile.

Then run:

```bash
node scripts/outreach.mjs status <workspace>
```

If it lists missing items, tell the user what's missing and stop unless they say to go ahead. Never `git add` anything under `outreach/workspace/`.

## 1. Discovery and contacts (Phases 1–2)

- Read the request: how many targets (default 5) and which role (default the first target job title in `user_profile.md`).
- Get the skip list: `node scripts/outreach.mjs contacted <workspace>`.
- Use the search tools this session has (web search, Firecrawl search and scrape, a job-search connector such as Indeed if connected) to find companies with an office in one of the user's local cities that are hiring for the role or expanding. Keep the URL of every fact.
- For each company, find a named recruiter, talent partner or hiring manager: the company's careers and team pages, press releases, and public LinkedIn profiles (for example `site:linkedin.com/in "<company>" recruiter <city>`). Confirm from a current source that they work there now; if you can't, drop them.
- Email addresses: use one only if it is published or returned as verified by a lookup tool. Otherwise put the LinkedIn profile URL in **Contact / Profile**. Paid lookups (for example Firecrawl's people and company enrichment) cost credits: say what it will cost and ask before using them.
- Privacy: search for companies and recruiters only. Never put the user's name, email, resume text or other personal details into a search query or any outside service.

## 2. Draft (Phases 3–5)

Write every target in the Standard Output Format to `outreach/workspace/runs/<YYYY-MM-DD>-<role-slug>.md`:

- Pick the proof point that best answers the company's need, and quote it in **Resume Proof Point Used** exactly as it appears in `resume_master.md` (the bullet without its leading `- `, bold label included).
- Mirror `voice_and_style.md`: its tone, sentence length and the phrasing in its samples. Use its sign-off, then the user's name and first link.
- Use only facts from the workspace and from the URLs you recorded.

## 3. Verify (mandatory, before showing anything)

```bash
node scripts/outreach.mjs check <workspace> outreach/workspace/runs/<file>.md
```

For every FAIL, rewrite that draft and run the check again until every target passes. Fix the writing, never the facts: if a number or tool isn't in the resume, remove it; if a contact has no source, find one or drop the target; if a company is outside the target area or was emailed in the last 30 days (a `!` warning), drop it. Then make the judgment calls the script can't: is the contact current, is the trigger recent and real, does it sound like the samples?

When everything passes, make sure each scorecard in the file says PASS, with the word count the checker reported.

## 4. Present

- Start with a short table: company, contact, title, city, and the source you confirmed them from. Then show the drafts (or link the run file) and list the companies you dropped, with why.
- Never send email. If the user explicitly asks, create Gmail **drafts** (not sent messages) for targets with a verified email, one per target, and say which ones you created.
- To track replies and follow-ups, they can paste the run file into the Outreach page under **Agent → Check agent output** and add the targets to their log.
