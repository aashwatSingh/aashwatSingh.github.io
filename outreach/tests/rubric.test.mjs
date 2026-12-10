import test from 'node:test';
import assert from 'node:assert/strict';
import { verify, bannedIn, numberClaims, techIn, domainMatches, splitSignoff, resolveProof, CHECKS } from '../js/rubric.js';
import { sampleStore } from '../js/sample.js';
import { countWords, sentences } from '../js/text.js';

const TODAY = '2026-12-10';
const store = sampleStore(TODAY);
const good = store.targets.find((t) => t.id === 's-bluebonnet');
const planted = store.targets.find((t) => t.id === 's-prairie');
const check = (report, id) => report.checks.find((c) => c.id === id);
const run = (patch) => verify({ ...good, ...patch }, store, { today: TODAY, targets: store.targets });

test('a good draft passes all six checks, in the blueprint order', () => {
  const r = verify(good, store, { today: TODAY, targets: store.targets });
  assert.deepEqual(r.checks.map((c) => c.label), ['Factual Grounding', 'Recruiter & Geo Accuracy', 'Voice Authenticity',
    'Brevity & Scannability', 'Relevance Bridge', 'Low-Friction CTA']);
  assert.equal(r.pass, true, JSON.stringify(r.checks.filter((c) => !c.pass)));
  assert.equal(r.passed, 6);
  assert.ok(r.words >= 75 && r.words <= 125);
  assert.equal(r.proof.id, 'p-fraud');
  assert.equal(CHECKS.length, 6);
});

test('the planted draft fails every check, with reasons', () => {
  const r = verify(planted, store, { today: TODAY, targets: store.targets });
  assert.equal(r.passed, 0);
  for (const c of r.checks) assert.ok(c.notes.length > 0, c.label);
});

test('grounding: numbers, tools and employers must come from the resume', () => {
  let r = run({ body: good.body.replace('32%', '45%') });
  assert.match(check(r, 'grounding').notes.join(), /45%/);
  r = run({ body: good.body.replace('Python and Kafka', 'Python and Kubernetes') });
  assert.match(check(r, 'grounding').notes.join(), /Kubernetes/);
  r = run({ body: good.body.replace('for a student fintech lab', 'at Goldman Sachs') });
  assert.match(check(r, 'grounding').notes.join(), /Goldman Sachs/);
  // Employers in the history are fine, and so are the company's own name and city.
  r = run({ body: good.body.replace('during', 'at Lone Star Freight during') });
  assert.equal(check(r, 'grounding').pass, true);
  // A quoted proof point that isn't in the proof bank fails.
  r = run({ proofId: '', proofText: '**Made up:** Did something that never happened resulting in 99% growth.' });
  assert.match(check(r, 'grounding').notes.join(), /isn’t a bullet/);
});

test('grounding: call lengths, times, dates and this year are not claims; the company context may hold numbers', () => {
  assert.deepEqual(numberClaims('A 10-minute chat at 2pm on Dec 14 or 15 minutes in 2027?', { years: ['2026', '2027'] }), []);
  assert.deepEqual(numberClaims('cut costs 40% and saved $1,200 for 3x growth').map((n) => n.value), ['40', '1200', '3']);
  const r = run({ need: 'payments for 200 new clinics', body: good.body.replace('real-time payments infrastructure.', 'payments for its 200 new clinics.') });
  assert.equal(check(r, 'grounding').pass, true, check(r, 'grounding').notes.join());
});

test('tech terms are matched by alias but plain English is left alone', () => {
  assert.deepEqual(techIn('Postgres, k8s and Node.js').map((x) => x.name), ['postgresql', 'node.js', 'kubernetes']);
  assert.deepEqual(techIn('I excel at the rest of the spring season, go swift').map((x) => x.name), []);
  assert.deepEqual(techIn('We use Next.js').map((x) => x.name), ['next.js']);
});

test('geo: named person, real title, non-shared address, source, local city', () => {
  let r = run({ contact: 'careers@bluebonnetpay.example' });
  assert.match(check(r, 'geo').notes.join(), /shared inbox/);
  r = run({ contact: 'jordan@gmail.com' });
  assert.match(check(r, 'geo').notes.join(), /domain/);
  assert.equal(run({ contact: 'jordan@gmail.com', verified: true }).checks[1].pass, true);
  r = run({ location: 'Austin, TX' });
  assert.match(check(r, 'geo').notes.join(), /target area/);
  r = run({ source: '', trigger: 'posting' });
  assert.match(check(r, 'geo').notes.join(), /source/);
  // A LinkedIn profile is both a contact and a source.
  r = run({ contact: 'https://www.linkedin.com/in/someone-123', source: '', trigger: 'posting' });
  assert.equal(check(r, 'geo').pass, true, check(r, 'geo').notes.join());
  r = run({ name: '[Recruiter Name]', title: 'Barista' });
  assert.equal(check(r, 'geo').notes.length, 2);
  // Remote counts only when the user accepts remote work.
  assert.equal(check(run({ location: 'Remote (US)' }), 'geo').pass, false);
  const remoteStore = { ...store, profile: { ...store.profile, arrangement: ['remote'] } };
  assert.equal(verify({ ...good, location: 'Remote (US)' }, remoteStore, { today: TODAY }).checks[1].pass, true);
});

test('email domains are matched to companies by name, initials or squashed name', () => {
  assert.equal(domainMatches('a@capitalone.com', 'Capital One'), true);
  assert.equal(domainMatches('a@ti.com', 'Texas Instruments'), true);
  assert.equal(domainMatches('a@att.com', 'AT&T'), true);
  assert.equal(domainMatches('a@jpmchase.com', 'JPMorgan Chase & Co.'), true);
  assert.equal(domainMatches('a@gmail.com', 'Toyota North America'), false);
});

test('voice: banned phrases, first person, long sentences, sign-off', () => {
  assert.deepEqual(bannedIn('I hope this email finds you well.').map((b) => b.phrase), ['I hope this email finds you well']);
  assert.equal(bannedIn('Our synergy is great').length, 1);
  assert.equal(bannedIn('a self-starter').length, 1);
  assert.equal(bannedIn('just following up here').length, 1);
  assert.equal(bannedIn('I’m writing to you').length, 1, 'curly apostrophes count');
  let r = run({ body: good.body.replace('Open to', 'Synergy aside, open to') });
  assert.match(check(r, 'voice').notes.join(), /synergy/i);
  r = run({ followup: 'Hi Jordan, bumping this to the top of your inbox. https://sam-rivera.example.com' });
  assert.match(check(r, 'voice').notes.join(), /follow-up/);
  r = run({ signoff: 'Cheers,' });
  assert.match(check(r, 'voice').notes.join(), /Best,/);
  r = run({ body: 'Bluebonnet Pay is hiring. '.repeat(20) + 'Chat?' });
  assert.match(check(r, 'voice').notes.join(), /never says “I”/);
});

test('brevity: 75–125 words, short paragraphs, 3–6 word subject, follow-up under 50', () => {
  let r = run({ body: 'Hi Jordan,\n\nShort note about payments at Bluebonnet Pay and my 32% result?' });
  assert.match(check(r, 'brevity').notes.join(), /words; keep it between 75 and 125/);
  r = run({ body: good.body.replace(/\n\n/g, ' ') });
  assert.match(check(r, 'brevity').notes.join(), /Paragraph 1/);
  r = run({ subject: 'Hello' });
  assert.match(check(r, 'brevity').notes.join(), /subject is 1 words?/);
  r = run({ subject: 'Re: quick intern question' });
  assert.match(check(r, 'brevity').notes.join(), /Re:/);
  r = run({ followup: `${'more words here '.repeat(17)}https://sam-rivera.example.com` });
  assert.match(check(r, 'brevity').notes.join(), /under 50/);
  r = run({ followup: '' });
  assert.match(check(r, 'brevity').notes.join(), /Write the Day 4 follow-up/);
});

test('relevance: names the company, points at the role or news, uses the proof, and the follow-up adds something new', () => {
  let r = run({ body: good.body.replaceAll('Bluebonnet Pay', 'your company') });
  assert.match(check(r, 'relevance').notes.join(), /Name Bluebonnet Pay/);
  r = run({ body: good.body.replace(/I built[^.]+\./, 'I like computers a lot and have for years.') });
  assert.match(check(r, 'relevance').notes.join(), /proof point/);
  r = run({ followup: 'Hi Jordan, any thoughts on my note? Still keen to talk.' });
  assert.match(check(r, 'relevance').notes.join(), /fresh angle/);
  r = run({ role: '', need: '', trigger: '', source: '' });
  assert.match(check(r, 'relevance').notes.join(), /Add the role/);
});

test('CTA: ends on one short question, never an interview demand', () => {
  let r = run({ body: good.body.replace(/Open to[^?]+\?/, 'I look forward to hearing from you about an interview.') });
  assert.equal(check(r, 'cta').notes.length, 2);
  r = run({ body: good.body.replace(/Open to[^?]+\?/, 'Could we talk? Maybe Tuesday or Wednesday this week, or next?') });
  assert.match(check(r, 'cta').notes.join(), /asks 2 questions/);
  r = run({ body: good.body.replace('10-minute', '45-minute') });
  assert.match(check(r, 'cta').notes.join(), /45 minutes/);
});

test('the 30-day rule is a warning, from the log', () => {
  const r = verify({ ...good, id: 'x', company: 'Trinity Freight Labs, Inc.' }, store, { today: TODAY, targets: store.targets });
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /already emailed/);
});

test('a sign-off at the end of a body is split off and not counted', () => {
  const s = splitSignoff('Hi,\n\nBody text here?\n\nBest,  \nSam Rivera  \nhttps://x.example.com');
  assert.deepEqual(s, { body: 'Hi,\n\nBody text here?', signoff: 'Best,', signature: 'Sam Rivera\nhttps://x.example.com' });
  const r = run({ body: `${good.body}\n\nBest,\nSam Rivera\nhttps://sam-rivera.example.com` });
  assert.equal(r.pass, true);
  assert.equal(r.words, countWords(good.body));
});

test('proof points resolve by id or by the quoted bullet, label or not', () => {
  const p = store.resume.proofs[1];
  assert.equal(resolveProof({ proofId: p.id }, store.resume), p);
  assert.equal(resolveProof({ proofText: '**Shipment tracking API:** Rewrote a shipment tracking API during my internship resulting in p95 latency falling from 900 ms to 240 ms using Node.js, PostgreSQL and Redis.' }, store.resume), p);
  assert.equal(resolveProof({ proofText: 'Rewrote a shipment tracking API during my internship resulting in p95 latency falling from 900 ms to 240 ms' }, store.resume), p);
  assert.equal(resolveProof({ proofText: 'Something else entirely, long enough to compare' }, store.resume), null);
});

test('sentences keep decimals and URLs whole', () => {
  assert.deepEqual(sentences('Latency fell 1.5s. See https://a.example.com/x.y now. Ok?'), ['Latency fell 1.5s.', 'See https://a.example.com/x.y now.', 'Ok?']);
});
