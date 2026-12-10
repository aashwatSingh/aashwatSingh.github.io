// The workspace files, the bundle, the Standard Output Format, the drafter, the log and the command line.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sampleStore } from '../js/sample.js';
import { emptyStore, cleanStore, proofLine, readiness, localCities } from '../js/store.js';
import {
  renderWorkspace, renderBundle, parseBundle, workspaceFromFiles, renderProfile, renderLog, parseLog, AGENT_FILES,
} from '../js/workspace.js';
import { renderTarget, renderTargets, parseAgentOutput } from '../js/format.js';
import { composeAll, composeSubject, rankProofs, localAnchor } from '../js/draft.js';
import { verify } from '../js/rubric.js';
import { followupDue, recentContact, dueItems, stats, setStatus, companyKey } from '../js/log.js';
import { countWords } from '../js/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TODAY = '2026-12-10';
const store = sampleStore(TODAY);
const agent = Object.fromEntries(AGENT_FILES.map((f) => [f, fs.readFileSync(path.join(ROOT, 'outreach/agent', f), 'utf8')]));

test('an empty workspace renders the blueprint templates, placeholders and all', () => {
  const files = renderWorkspace(emptyStore());
  assert.match(files['user_profile.md'], /^# User Profile & Targeting Criteria\n\n- \*\*Full Name:\*\* \[Your Name\]\n- \*\*Current Location:\*\* \[City, State, ZIP\]/);
  assert.match(files['resume_master.md'], /## Key Quantifiable Achievements \(The "Proof Bank"\)\n- \*\*\[Achievement 1\]:\*\* \[Action\] resulting in \[Metric\/Outcome\] using \[Tool\/Skill\]\./);
  assert.match(files['voice_and_style.md'], /- \*\*Sample Writing \(Paste 1–2 emails you actually wrote\):\*\*\n  > "\[Paste/);
  assert.match(files['outreach_log.md'], /\| Date \| Company \| Recruiter Name \| Role \/ Title \| Email \/ LinkedIn \| Target Job \| Status \| Follow-up Due \|/);
  // Reading the templates back gives an empty workspace, not one full of brackets.
  const back = workspaceFromFiles(files);
  assert.deepEqual(back.profile, emptyStore().profile);
  assert.equal(back.resume.proofs.length, 0);
  assert.equal(back.voice.samples, '');
  assert.equal(readiness(back).ready, false);
});

test('the workspace survives a round trip through the bundle', () => {
  const md = renderBundle(store, agent, { today: TODAY });
  for (const f of [...AGENT_FILES, 'user_profile.md', 'resume_master.md', 'voice_and_style.md', 'outreach_log.md']) {
    assert.match(md, new RegExp(`<!-- BEGIN ${f.replace('.', '\\.')} -->`));
  }
  const files = parseBundle(md);
  assert.equal(files['system_prompt.md'], agent['system_prompt.md'].trim());
  const back = workspaceFromFiles(files);
  assert.deepEqual(back.profile, store.profile);
  assert.deepEqual(back.resume.proofs.map(proofLine), store.resume.proofs.map(proofLine));
  assert.equal(back.resume.valueProp, store.resume.valueProp);
  assert.equal(back.resume.skills, store.resume.skills);
  assert.equal(back.resume.history, store.resume.history);
  assert.deepEqual(back.voice, store.voice);
  assert.deepEqual(back.targets.map((t) => [t.company, t.name, t.status, t.sentOn]).sort(),
    store.targets.map((t) => [t.company, t.name, t.status, t.sentOn]).sort());
});

test('a single pasted file is recognised by its title', () => {
  const files = parseBundle(renderProfile(store.profile));
  assert.deepEqual(Object.keys(files), ['user_profile.md']);
});

test('the log table escapes pipes, skips the template example, and maps statuses', () => {
  const t = { ...store.targets[1], company: 'Pipe | Co' };
  const md = renderLog([t]);
  assert.match(md, /Pipe \\\| Co/);
  const rows = parseLog(`${md}| 2026-12-01 | Example Co | Jane Doe | Tech Recruiter | jane@example.com | SWE | Drafted | 2026-12-05 |\n| 2026-12-02 | Acme | Kim | Recruiter | k@acme.com | SWE | Followed up | |`);
  assert.deepEqual(rows.map((r) => [r.company, r.status, r.sentOn]), [['Pipe | Co', 'sent', t.sentOn], ['Acme', 'followed-up', '2026-12-02']]);
});

test('the Standard Output Format round-trips through the agent-output parser', () => {
  const md = renderTargets(store.targets, store, { today: TODAY, targets: store.targets });
  const back = parseAgentOutput(md, store);
  assert.equal(back.length, store.targets.length);
  for (const [i, t] of store.targets.entries()) {
    assert.equal(back[i].company, t.company);
    assert.equal(back[i].name, t.name);
    assert.equal(back[i].title, t.title);
    assert.equal(back[i].location, t.location);
    assert.equal(back[i].contact, t.contact);
    assert.equal(back[i].subject, t.subject);
    assert.equal(back[i].body, t.body);
    assert.equal(back[i].followup, t.followup);
    assert.equal(back[i].signoff, 'Best,');
    // The re-parsed draft gets the same verdict.
    const a = verify(t, store, { today: TODAY });
    const b = verify({ ...back[i], id: t.id }, store, { today: TODAY });
    assert.deepEqual(b.checks.map((c) => c.pass), a.checks.map((c) => c.pass), t.company);
  }
  assert.equal(back[0].agentScore, '6/6 pass');
  assert.deepEqual(back[3].agentFails.length, 6);
});

test('the parser tolerates code fences, Markdown links, other dashes and parentheses in titles', () => {
  const md = ['```markdown', '## Target #2 – Acme Corp – Dana Cruz (Recruiter (University))',
    '- **Location:** Plano, TX', '- **Contact / Profile:** [Dana on LinkedIn](https://www.linkedin.com/in/dana-cruz)',
    '- **Trigger / Context:** [Intern posting](https://acme.example.com/jobs/1)', '- **Resume Proof Point Used:** Built X.',
    '', '#### Initial Cold Email', '**Subject:** SWE intern — Acme', '', 'Hi Dana,', '', 'Body?', '', 'Thanks,', 'Sam',
    '', '#### Day 4 Follow-Up', '**Subject:** Re: SWE intern — Acme', '', 'Here is the link.', '```'].join('\n');
  const [t] = parseAgentOutput(md);
  assert.equal(t.company, 'Acme Corp');
  assert.equal(t.name, 'Dana Cruz');
  assert.equal(t.title, 'Recruiter (University)');
  assert.equal(t.contact, 'Dana on LinkedIn https://www.linkedin.com/in/dana-cruz');
  assert.equal(t.source, 'https://acme.example.com/jobs/1');
  assert.equal(t.body, 'Hi Dana,\n\nBody?');
  assert.equal(t.signoff, 'Thanks,');
  assert.equal(t.followup, 'Here is the link.');
});

test('renderTarget writes failures with their reasons, and the word count on the voice line', () => {
  const planted = store.targets.find((t) => t.id === 's-prairie');
  const md = renderTarget(4, planted, store);
  assert.match(md, /^### Target #4: Prairie Robotics — Alex Kim \(Recruiting Lead\)/);
  assert.match(md, /- Voice Authenticity: FAIL \(Word count: \d+\) — Cut from the email/);
  assert.match(md, /\nBest, {2}\nSam Rivera {2}\nhttps:\/\/sam-rivera\.example\.com\n/);
});

test('the drafter writes emails that pass, for every proof point and a range of targets', () => {
  const targets = [
    { company: 'Mesquite Health', name: 'Lena Ortiz', title: 'University Recruiter', location: 'Dallas, TX', contact: 'lena.ortiz@mesquitehealth.example',
      role: 'Software Engineer Intern', need: 'patient scheduling', source: 'https://jobs.example.com/1' },
    { company: 'Addison Logistics Group', name: 'Omar Haddad', title: 'Engineering Manager', location: 'Addison, TX',
      contact: 'https://www.linkedin.com/in/example-omar', role: 'Backend Engineer Intern', need: '' },
    { company: 'Plano Payments', name: 'Ana Silva', title: 'Talent Acquisition Partner', location: 'Plano, Texas',
      contact: 'asilva@planopayments.example', role: '', need: 'fraud detection for card payments', trigger: 'Series B, https://news.example.com/x' },
  ];
  for (const raw of targets) {
    for (const proof of store.resume.proofs) {
      const t = cleanStore({ targets: [{ ...raw, proofId: proof.id }] }).targets[0];
      Object.assign(t, composeAll(store, t));
      const r = verify(t, store, { today: TODAY });
      assert.equal(r.pass, true, `${raw.company} × ${proof.label}: ${JSON.stringify(r.checks.filter((c) => !c.pass))}\n${t.body}\n${t.followup}`);
    }
  }
});

test('relevance mapping ranks the proof point that answers the need first', () => {
  const ranked = rankProofs(store.resume, { role: 'Backend Engineer Intern', need: 'shipment tracking APIs on PostgreSQL', trigger: '' });
  assert.equal(ranked[0].proof.id, 'p-api');
  assert.ok(ranked[0].matches.includes('shipment'));
  assert.equal(rankProofs(store.resume, { role: '', need: 'clinic no-shows', trigger: '' })[0].proof.id, 'p-clinic');
});

test('subjects are 3–6 words and the local anchor names both cities', () => {
  for (const proof of store.resume.proofs) {
    const s = composeSubject(store, { company: 'A Very Long Company Name Holdings', role: 'Senior Software Development Engineer in Test Intern' }, proof);
    assert.ok(countWords(s) >= 3 && countWords(s) <= 6, s);
  }
  assert.equal(localAnchor(store.profile, { location: 'Frisco, TX' }), "I'm based in Richardson, a short drive from your Frisco office");
  assert.equal(localAnchor(store.profile, { location: 'Richardson, TX' }), "I'm based right here in Richardson");
  assert.equal(localAnchor(store.profile, { location: 'Remote' }), '');
  assert.deepEqual(localCities({ location: 'Richardson, TX 75080', area: 'Plano TX; Frisco, [e.g.]' }), ['richardson', 'plano', 'frisco']);
});

test('the log: Day 4 follow-ups skip weekends, the 30-day rule, stats and status dates', () => {
  assert.equal(followupDue({ status: 'sent', sentOn: '2026-12-07' }), '2026-12-11'); // Mon → Fri
  assert.equal(followupDue({ status: 'sent', sentOn: '2026-12-08' }), '2026-12-14'); // Tue → Sat → Mon
  assert.equal(followupDue({ status: 'sent', sentOn: '2026-12-09' }), '2026-12-14'); // Wed → Sun → Mon
  assert.equal(followupDue({ status: 'replied', sentOn: '2026-12-09' }), '');
  const log = [{ id: 'a', company: 'Acme, Inc.', sentOn: '2026-11-15' }, { id: 'b', company: 'acme', sentOn: '2026-10-01' }];
  assert.equal(recentContact(log, { id: 'c', company: 'ACME Corp' }, TODAY).id, 'a');
  assert.equal(recentContact(log, { id: 'c', company: 'ACME Corp' }, '2026-12-20'), null);
  assert.equal(companyKey('The Acme Group, LLC'), 'acme');
  const items = dueItems(store.targets, TODAY);
  assert.deepEqual(items.map((i) => [i.kind, i.target.company]), [['followup', 'Trinity Freight Labs']]);
  const st = stats(store.targets, TODAY);
  assert.deepEqual([st.drafted, st.sent, st.replied, st.due], [2, 2, 1, 1]);
  assert.equal(st.replyRate, 0.5);
  const sent = setStatus({ status: 'drafted', sentOn: '' }, 'sent', TODAY);
  assert.equal(sent.sentOn, TODAY);
  const back = setStatus(sent, 'drafted', TODAY);
  assert.equal(back.sentOn, '');
});

test('cleanStore keeps good data and drops garbage', () => {
  assert.deepEqual(cleanStore(null), emptyStore());
  assert.deepEqual(cleanStore(JSON.parse(JSON.stringify(store))), store);
  const s = cleanStore({ targets: [{ company: '' }, { company: 'X', status: 'weird', sentOn: 'nope', id: '../../etc' }, 5],
    resume: { proofs: [{}, { label: 'L' }] }, profile: { arrangement: ['remote', 'mars'] } });
  assert.equal(s.targets.length, 1);
  assert.equal(s.targets[0].status, 'drafted');
  assert.equal(s.targets[0].sentOn, '');
  assert.notEqual(s.targets[0].id, '../../etc');
  assert.equal(s.resume.proofs.length, 1);
  assert.deepEqual(s.profile.arrangement, ['remote']);
});

test('the command line: init, status, contacted and check', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outreach-'));
  const cli = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/outreach.mjs'), ...args], { encoding: 'utf8' });

  let r = cli('init', path.join(dir, 'ws'));
  assert.equal(r.status, 0);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'ws')).sort(), ['outreach_log.md', 'resume_master.md', 'user_profile.md', 'voice_and_style.md']);
  r = cli('status', path.join(dir, 'ws'));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Missing: your name/);

  fs.writeFileSync(path.join(dir, 'bundle.md'), renderBundle(store, agent, { today: TODAY }));
  r = cli('status', path.join(dir, 'bundle.md'));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  r = cli('contacted', path.join(dir, 'bundle.md'), '--today', TODAY);
  assert.match(r.stdout, /Trinity Freight Labs/);
  assert.match(r.stdout, /Cedar Hollow Health/);

  const good = store.targets.find((t) => t.id === 's-bluebonnet');
  fs.writeFileSync(path.join(dir, 'good.md'), renderTargets([good], store));
  r = cli('check', path.join(dir, 'bundle.md'), path.join(dir, 'good.md'), '--today', TODAY);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /1 of 1 drafts pass all six checks/);

  const planted = store.targets.find((t) => t.id === 's-prairie');
  const trinity = { ...good, company: 'Trinity Freight Labs' };
  fs.writeFileSync(path.join(dir, 'mixed.md'), renderTargets([good, planted, trinity], store));
  r = cli('check', path.join(dir, 'bundle.md'), path.join(dir, 'mixed.md'), '--today', TODAY, '--json');
  assert.equal(r.status, 1);
  const json = JSON.parse(r.stdout);
  assert.deepEqual(json.map((x) => x.pass), [true, false, false]);
  assert.match(json[2].warnings[0], /already emailed/);

  r = cli('check', path.join(dir, 'ws'), path.join(dir, 'empty.md'));
  assert.equal(r.status, 2);
  r = cli('nonsense');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /init \[dir\]/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the agent files carry the blueprint: prompt principles, phases, format and the six checks', () => {
  assert.match(agent['system_prompt.md'], /Zero Hallucination/);
  assert.match(agent['system_prompt.md'], /NEVER send emails automatically/);
  for (const phase of ['Phase 1: Local Company Discovery', 'Phase 2: Recruiter & Hiring Manager Identification', 'Phase 3: Relevance Mapping',
    'Phase 4: Precision Cold Email Drafting', 'Phase 5: Follow-Up Sequence Generation', '#### Verification Scorecard']) {
    assert.ok(agent['workflow.md'].includes(phase), phase);
  }
  for (const label of ['Factual Grounding', 'Recruiter & Geo Accuracy', 'Voice Authenticity', 'Brevity & Scannability', 'Relevance Bridge', 'Low-Friction CTA']) {
    assert.ok(agent['verification_rubric.md'].includes(label), label);
  }
  const skill = fs.readFileSync(path.join(ROOT, '.claude/skills/recruiter-outreach/SKILL.md'), 'utf8');
  assert.match(skill, /^---\nname: recruiter-outreach\n/);
  assert.match(skill, /node scripts\/outreach\.mjs check/);
  assert.ok(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').includes('outreach/workspace/'));
  execFileSync(process.execPath, ['--check', path.join(ROOT, 'outreach/js/app.js')]);
});
