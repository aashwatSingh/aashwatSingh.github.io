// The blueprint's Standard Output Format (section 5): one block per target with the email, the Day 4
// follow-up and the Verification Scorecard. Written for copying, and read back from an agent's answer.

import { proofLine } from './store.js';
import { verify, splitSignoff, resolveProof } from './rubric.js';
import { urls } from './text.js';

const firstLink = (links) => urls(links)[0] || '';
const stripSubject = (s) => String(s || '').replace(/^re:\s*/i, '');

/** One target in the Standard Output Format, with the real scorecard (failures say why). */
export function renderTarget(n, target, store, report = verify(target, store)) {
  const proof = report.proof || resolveProof(target, store.resume);
  const { body } = splitSignoff(target.body);
  const signoff = store.voice.signoff || target.signoff || 'Best,';
  const name = store.profile.name || '[Your Name]';
  const link = firstLink(store.profile.links) || '[LinkedIn / Portfolio Link]';
  const trigger = [target.trigger, target.source && !String(target.trigger).includes(target.source) ? target.source : '']
    .filter(Boolean).join(' · ');
  const score = report.checks.map((c) => {
    const words = c.id === 'voice' ? ` (Word count: ${report.words})` : '';
    return `- ${c.label}: ${c.pass ? 'PASS' : 'FAIL'}${words}${c.pass ? '' : ` — ${c.notes.join(' ')}`}`;
  });
  return [
    `### Target #${n}: ${target.company} — ${target.name || '[Recruiter Name]'} (${target.title || '[Title]'})`,
    `- **Location:** ${target.location || '[City, State]'}`,
    `- **Contact / Profile:** ${target.contact || '[Email or LinkedIn URL]'}`,
    `- **Trigger / Context:** ${trigger || '[Open role URL or recent company news]'}`,
    `- **Resume Proof Point Used:** ${proof ? proofLine(proof) : target.proofText || '[Exact bullet from resume_master.md]'}`,
    '',
    '#### Initial Cold Email',
    `**Subject:** ${target.subject}`,
    '',
    body,
    '',
    `${signoff}  `,
    `${name}  `,
    link,
    '',
    '#### Day 4 Follow-Up',
    `**Subject:** Re: ${stripSubject(target.subject)}`,
    '',
    target.followup,
    '',
    '#### Verification Scorecard',
    ...score,
    '',
  ].join('\n');
}

export function renderTargets(targets, store, ctx = {}) {
  return targets.map((t, i) => renderTarget(i + 1, t, store, verify(t, store, ctx))).join('\n---\n\n');
}

// ---------------------------------------------------------------- reading an agent's answer

const unlink = (s) => String(s || '').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => (text === url ? url : `${text} ${url}`));

function section(block, title) {
  const re = new RegExp(`^#{2,6}\\s*${title}[^\\n]*\\n([\\s\\S]*?)(?=^#{2,6}\\s|$(?![\\s\\S]))`, 'im');
  const m = block.match(re);
  return m ? m[1].replace(/^\s*---\s*$/m, '').trim() : '';
}

function emailParts(text) {
  const m = text.match(/^\s*\*{0,2}Subject:\*{0,2}\s*(.*)$/im);
  const subject = m ? m[1].replace(/\*+/g, '').trim() : '';
  const rest = m ? text.slice(m.index + m[0].length) : text;
  return { subject, rest: rest.trim() };
}

/** "Company — Name (Title)" → parts. Dashes of any width; titles may hold their own parentheses. */
function header(line) {
  const [company, ...rest] = line.split(/\s+[—–-]\s+/);
  const who = rest.join(' — ').trim();
  const m = who.match(/^(.*?)\s*\((.*)\)\s*$/);
  return { company: company.trim(), name: (m ? m[1] : who).trim(), title: (m ? m[2] : '').trim() };
}

/**
 * Targets from an agent's answer in the Standard Output Format. Tolerates code fences, links in Markdown form,
 * and small heading changes. Each target keeps the agent's own scorecard claim so it can be compared.
 */
export function parseAgentOutput(md, store = null) {
  const text = String(md || '').replace(/\r\n?/g, '\n').replace(/^\s*```[\w-]*\s*$/gm, '');
  const heads = [...text.matchAll(/^#{2,4}\s*Target\s*#?\s*\d*\s*[:.–—-]?\s*(.+)$/gim)];
  const out = [];
  heads.forEach((h, i) => {
    const block = text.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : text.length);
    const fields = new Map();
    const intro = block.split(/^#{2,6}\s/m)[0];
    for (const m of intro.matchAll(/^\s*[-*]\s*\*\*(.+?):?\*\*:?\s*(.*)$/gm)) fields.set(m[1].replace(/:$/, '').trim().toLowerCase(), m[2].trim());
    const field = (...names) => { for (const n of names) for (const [k, v] of fields) if (k.startsWith(n)) return v; return ''; };
    const email = emailParts(section(block, 'Initial Cold Email'));
    const signed = splitSignoff(email.rest);
    const follow = emailParts(section(block, 'Day\\s*4\\s*Follow'));
    const score = section(block, 'Verification Scorecard');
    const claims = [...score.matchAll(/^\s*[-*]\s*([^:\n]+):\s*\**(PASS|FAIL)/gim)].map((m) => ({ label: m[1].trim(), pass: m[2].toUpperCase() === 'PASS' }));
    const trigger = unlink(field('trigger', 'context'));
    const who = header(h[1].trim());
    const titles = store ? String(store.profile.titles).split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [];
    const role = field('target job', 'role') || titles.find((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(`${trigger} ${email.subject}`)) || '';
    out.push({
      ...who,
      location: unlink(field('location')),
      contact: unlink(field('contact', 'email', 'linkedin')),
      trigger, source: urls(trigger).join(' '), role,
      proofText: field('resume proof', 'proof'),
      subject: email.subject, body: signed.body, signoff: signed.signoff, signature: signed.signature,
      followup: follow.rest,
      agentScore: claims.length ? `${claims.filter((c) => c.pass).length}/${claims.length} pass` : '',
      agentFails: claims.filter((c) => !c.pass).map((c) => c.label),
    });
  });
  return out;
}
