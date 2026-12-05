# Outreach drafts

Send these only after the PR is open. Replace `<PR link>` with the real link.

---

## Email to team@exceptionless.io

**Subject:** UT Dallas CS student: fix for #1297 (dates in the event grid), and an internship question

Hi Eric and the Exceptionless team,

I'm Aashwat Singh, a computer science student at UT Dallas, living in Frisco. I've been reading through
the Exceptionless codebase and opened a pull request for issue #1297, which asks for real dates in the event
grid instead of only "3 hours ago":

<PR link>

Events newer than 30 minutes still show the live relative time. Older events show the date and time, with
the full timestamp on hover. Recent rows switch over on their own as they age, and older rows don't run a
timer. I added 11 Vitest tests that follow the Arrange / Act / Assert convention in your AGENTS.md, and the
events test suite and svelte-check both pass.

While I was working on it, I also found that #2678 had already been fixed in #2756 but the issue is still
open, in case you want to close it.

I'm looking for a software engineering internship for summer 2027, and I'd love to do more of this kind of
work with a small team that ships a real product. If you have room for an intern, or a part-time role during
the semester, I'd be glad to talk. My résumé is attached. I work mostly in TypeScript, React and Python, and
I've built full-stack apps on PostgreSQL and Supabase.

Either way, I'm happy to make any changes you want on the PR, and I'd like to pick up another issue after it.

Thanks,
Aashwat Singh
UT Dallas, B.S. Computer Science (2028)
github.com/aashwatSingh · linkedin.com/in/aashwat-singh

**Attach:** your résumé PDF (`Aashwat_Singh_SWE_Resume`)

---

## LinkedIn connection note to Eric J. Smith (300-character limit)

Hi Eric, I'm a UT Dallas CS student in Frisco. I opened a PR on Exceptionless for #1297 (showing real
dates in the event grid) and would love to learn about any internship openings at Exceptionless or CodeSmith.
Thanks for keeping it open source!

---

## Follow-up (7 to 10 days later, reply on the same thread)

Hi Eric, just following up. [The PR was merged, thanks for the review / I've pushed the changes from the
review.] I'm still very interested in interning with you, and I'm happy to take on another issue in the
meantime. #1286 looks like a good next one.
