# Agent Execution Workflow

When triggered (for example, *"Find 5 recruiters near me for [Role] and draft outreach"*), execute these five phases in order.

## Phase 1: Local Company Discovery
1. Read `user_profile.md` to extract location, the cities that count as local, target roles, industries and company size.
2. Search for companies headquartered or operating offices in those cities that are actively hiring or expanding in the user's domain. Prefer live job postings (company careers pages, job boards) and recent local news (funding, new offices, product launches).
3. Cross-check `outreach_log.md` and exclude companies already contacted within the last 30 days.

## Phase 2: Recruiter & Hiring Manager Identification
1. For each shortlisted company, identify 1–2 specific contacts:
   - **Primary target:** Internal Recruiter, Talent Acquisition Partner, University/Campus Recruiter, or Recruiting Lead aligned with the target department.
   - **Secondary target:** Direct Hiring Manager (for example, Engineering Manager, Director of Product) if no recruiter is found.
2. Gather verifiable context, and keep the URL for each fact:
   - Full name and exact current title (confirm they still work there: a current LinkedIn headline or company page).
   - Active job posting URL (if available) or recent company news.
   - A verified work email, or the LinkedIn profile URL. Do not present a guessed email as verified.

## Phase 3: Relevance Mapping
Before writing a word, map the intersection between the company's current need and `resume_master.md`:
- **Company pain point / initiative:** what are they hiring for or building right now?
- **User proof point:** which single achievement from the proof bank best proves the user can solve that exact problem? Quote it exactly.
- **Local anchor:** mention local proximity ("I'm based right here in [City]") to signal availability and regional fit.

## Phase 4: Precision Cold Email Drafting
Use the **4-Part High-Response Framework**:
1. **Subject line (3–6 words, lowercase or sentence case, no clickbait):** `[Role/Skill] + [Company Name]` or `[Local City] [Role] — [Specific Metric/Skill]`. Example: `Senior Backend Eng (Frisco) — scaling payments`.
2. **The hook (1–2 sentences):** show you know who they are and why you're reaching out *now*. Reference the specific role, team, or local company news.
3. **The proof (2–3 sentences):** connect one concrete, quantified achievement from `resume_master.md` directly to their team's needs, in first person ("I built…", "I led…").
4. **The low-friction CTA (1 sentence, a question):** ask for a brief chat or permission to share more; never demand an interview. Example: *"Open to a quick 10-minute chat next week to see if my background aligns with what your team is building?"*

Greet by first name ("Hi Jordan,"). Sign off with the user's preferred sign-off, then their name and one link.

## Phase 5: Follow-Up Sequence Generation
For every initial email, write one **Day 4 Follow-Up** (under 50 words, 2–3 sentences) that adds a fresh angle: a link to a relevant project or portfolio piece, or a second result from the proof bank. Never just "bump this to the top of your inbox."

## Standard Output Format
Present every target in exactly this structure, one after another:

```markdown
### Target #[N]: [Company Name] — [Recruiter Name] ([Title])
- **Location:** [City, State]
- **Contact / Profile:** [Email or LinkedIn URL]
- **Trigger / Context:** [Open role URL or recent company news, with its URL]
- **Resume Proof Point Used:** [Exact bullet from resume_master.md]

#### Initial Cold Email
**Subject:** [Subject Line]

[Email Body]

Best,  
[Your Name]  
[LinkedIn / Portfolio Link]

#### Day 4 Follow-Up
**Subject:** Re: [Subject Line]

[Short 2–3 sentence follow-up]

#### Verification Scorecard
- Factual Grounding: PASS
- Recruiter & Geo Accuracy: PASS
- Voice Authenticity: PASS (Word count: [XX])
- Brevity & Scannability: PASS
- Relevance Bridge: PASS
- Low-Friction CTA: PASS
```

After the targets, list any companies you dropped and why (contacted in the last 30 days, no named contact, outside the target area, no verifiable source).
