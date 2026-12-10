# 6-Point Verification Rubric

Before outputting any draft, audit it against all six criteria. If any criterion scores **FAIL**, revise the draft before presenting it. The Day 4 follow-up is held to the same checks.

| Check | Verification Criteria | Pass / Fail |
| :--- | :--- | :--- |
| **1. Factual Grounding** | Every metric, tool, and job title matches `resume_master.md` verbatim. Zero fabricated claims. | `[PASS/FAIL]` |
| **2. Recruiter & Geo Accuracy** | Contact currently works at the target company; company has a verified presence in the user's target area. | `[PASS/FAIL]` |
| **3. Voice Authenticity** | Reads like a real human matching `voice_and_style.md`. Zero banned AI clichés. | `[PASS/FAIL]` |
| **4. Brevity & Scannability** | Body is 75–125 words, uses short paragraphs (max 2–3 lines), and is readable on a mobile screen in <10 seconds. | `[PASS/FAIL]` |
| **5. Relevance Bridge** | Explicitly connects a specific user achievement to a real company need or open role. | `[PASS/FAIL]` |
| **6. Clear, Low-Friction CTA** | Ends with a single, easy-to-answer question requiring minimal effort from the recruiter. | `[PASS/FAIL]` |

## How each check is applied

The Outreach checker (`outreach/js/rubric.js`, run with `node scripts/outreach.mjs check`) applies these rules mechanically. Passing it is required, not sufficient: it can't tell whether a person still works somewhere, so confirm that from a current source.

1. **Factual Grounding**
   - Every number in the subject, email and follow-up (percentages, counts, money, multipliers) appears in `resume_master.md`, `user_profile.md`, or the company context you found. Call lengths ("10-minute"), clock times, dates and the current or next year are not claims.
   - Every tool or technology named (Python, Kafka, AWS, React…) appears in the resume, or in the company's own posting when describing the company.
   - Every organisation the user claims ("I interned at X", "at X, I built…") appears in the resume.
   - "Resume Proof Point Used" is a bullet from the proof bank, quoted exactly.
2. **Recruiter & Geo Accuracy**
   - A named contact with a title that is a recruiter, talent partner or hiring manager.
   - A work email or LinkedIn profile URL. Shared inboxes (info@, careers@, jobs@, hr@, talent@, recruiting@…) fail.
   - An email's domain matches the company (acme.com for Acme Corp), unless the user has confirmed it.
   - A source URL: the posting, a news link, or the contact's LinkedIn profile.
   - The company location is one of the cities that count as local, or is "Remote" when the user accepts remote work.
3. **Voice Authenticity**
   - None of the banned phrases below, in the subject, email or follow-up.
   - Written in first person; no sentence over 30 words; at most one exclamation mark.
   - The sign-off matches the user's preference.
4. **Brevity & Scannability**
   - Email body (greeting to question, not counting the sign-off) is 75–125 words.
   - Each paragraph is at most 3 sentences and 60 words.
   - Subject is 3–6 words, with no exclamation marks, fake "Re:"/"Fwd:", or ALL CAPS.
   - The follow-up exists, is under 50 words, and is at most 3 sentences.
5. **Relevance Bridge**
   - The email names the company, and points at the role, team, need or news.
   - It carries the chosen proof point: its number, or enough of its words.
   - The follow-up adds something new: a link, or a second result not used in the email.
6. **Low-Friction CTA**
   - The last sentence is a question, and the closing paragraph asks only one.
   - It asks for a short chat (20 minutes or less), not an interview, a call by a deadline, or "I look forward to hearing from you."

## Banned phrases

The blueprint's own: "I hope this email finds you well", "I am writing to express my interest", "passionate self-starter", "synergy", "rockstar", "please find attached".

Also banned, because they read as a template, an AI, or a plea: "hope this message finds you", "hope you are doing well", "hope all is well", "I am writing to", "I'm writing to", "express my interest", "I wanted to reach out", "I am reaching out to", "to whom it may concern", "dear sir or madam", "dear hiring manager", "ninja", "self-starter", "go-getter", "team player", "results-driven", "detail-oriented", "proven track record", "wealth of experience", "think outside the box", "hit the ground running", "fast-paced environment", "dynamic team", "cutting-edge", "game-changer", "leverage my", "delve", "ever-evolving", "in today's", "a testament to", "I am confident that", "would be a great fit", "perfect fit", "unique opportunity", "esteemed", "thrilled", "excited to apply", "any opportunity", "any position", "any role", "I know you're busy", "sorry to bother", "sorry to bug", "grateful for any", "please consider me", "give me a chance", "I'll do anything", "at your earliest convenience", and in follow-ups "bumping this", "top of your inbox", "circling back", "just following up", "just checking in", "following up on my previous", "per my last email", "did you get a chance".
