// The blueprint's four workspace files (user_profile.md, resume_master.md, voice_and_style.md, outreach_log.md):
// written out in exactly its layout, read back in, and packed with the agent's instructions into one bundle.

import { ARRANGEMENTS, STATUSES, emptyStore, cleanStore, proofLine, splitProof, newId } from './store.js';
import { followupDue } from './log.js';
import { isPlaceholder } from './text.js';

export const AGENT_FILES = ['system_prompt.md', 'workflow.md', 'verification_rubric.md'];
export const WORKSPACE_FILES = ['user_profile.md', 'resume_master.md', 'voice_and_style.md', 'outreach_log.md'];

const PROFILE_FIELDS = [
  ['name', 'Full Name', '[Your Name]'],
  ['location', 'Current Location', '[City, State, ZIP]'],
  ['radius', 'Target Radius', '[e.g., Within 25 miles of Frisco, TX / DFW Metroplex]'],
  ['area', 'Cities That Count as Local', '[e.g., Dallas, Richardson, Plano, Frisco, Irving]'],
  ['arrangement', 'Work Arrangement', '[On-site / Hybrid / Remote]'],
  ['titles', 'Target Job Titles', '[e.g., Senior Software Engineer, Product Manager, Data Analyst]'],
  ['industries', 'Target Industries', '[e.g., FinTech, SaaS, Healthcare Tech, Aerospace]'],
  ['size', 'Company Size Preference', '[e.g., Series B+ Startups, Mid-Market, Fortune 500]'],
  ['links', 'Portfolio / LinkedIn / GitHub', '[URLs]'],
  ['availability', 'Availability for Calls', '[e.g., Tue–Thu 10am–3pm CST]'],
];

const VOICE_FIELDS = [
  ['tone', 'Tone', '[e.g., Direct, warm, peer-to-peer, confident without arrogance]'],
  ['structure', 'Sentence Structure', 'Short to medium sentences. Conversational, not academic.'],
  ['signoff', 'Sign-off Preference', '[e.g., "Best," / "Thanks,"]'],
];
const SAMPLE_LABEL = 'Sample Writing (Paste 1–2 emails you actually wrote)';
const SAMPLE_PLACEHOLDER = '"[Paste a real email or message you wrote so the agent can mirror your natural phrasing.]"';

const LOG_HEAD = ['Date', 'Company', 'Recruiter Name', 'Role / Title', 'Email / LinkedIn', 'Target Job', 'Status', 'Follow-up Due'];

const or = (v, placeholder) => (String(v || '').trim() ? String(v).trim() : placeholder);
const cell = (v) => String(v || '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim();

// ---------------------------------------------------------------- writing

export function renderProfile(profile) {
  const value = (key, ph) => (key === 'arrangement'
    ? or(ARRANGEMENTS.filter((a) => profile.arrangement.includes(a.id)).map((a) => a.label).join(' / '), ph)
    : or(profile[key], ph));
  return ['# User Profile & Targeting Criteria', '', ...PROFILE_FIELDS.map(([k, label, ph]) => `- **${label}:** ${value(k, ph)}`), ''].join('\n');
}

export function renderResume(resume) {
  const proofs = resume.proofs.length
    ? resume.proofs.map((p) => `- ${proofLine(p)}`)
    : [1, 2, 3].map((n) => `- **[Achievement ${n}]:** [Action] resulting in [Metric/Outcome] using [Tool/Skill].`);
  const skills = resume.skills
    ? resume.skills.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => (/^[-*]\s/.test(l) ? l : `- ${l}`))
    : ['- [Skill Group 1]: [List]', '- [Skill Group 2]: [List]'];
  return [
    '# Master Resume & Proof Points', '',
    '## Core Value Proposition (1-2 Sentences)', or(resume.valueProp, '[Summarize what you do best and the measurable impact you create.]'), '',
    '## Key Quantifiable Achievements (The "Proof Bank")', ...proofs, '',
    '## Technical & Domain Skills', ...skills, '',
    '## Work History', or(resume.history, '[Paste full chronological resume here.]'), '',
  ].join('\n');
}

export function renderVoice(voice) {
  const sample = voice.samples ? voice.samples.split('\n').map((l) => `  > ${l}`.trimEnd()) : [`  > ${SAMPLE_PLACEHOLDER}`];
  return ['# Voice & Style Guidelines', '', ...VOICE_FIELDS.map(([k, label, ph]) => `- **${label}:** ${or(voice[k], ph)}`),
    `- **${SAMPLE_LABEL}:**`, ...sample, ''].join('\n');
}

const statusLabel = (id) => (STATUSES.find((s) => s.id === id) || STATUSES[0]).label;

export function renderLog(targets) {
  const rows = [...targets]
    .sort((a, b) => (a.sentOn || a.date || a.created).localeCompare(b.sentOn || b.date || b.created))
    .map((t) => [t.sentOn || t.date || t.created.slice(0, 10), t.company, t.name, t.title, t.contact, t.role, statusLabel(t.status), followupDue(t)]);
  return ['# Outreach Tracker', '', `| ${LOG_HEAD.join(' | ')} |`, `| ${LOG_HEAD.map(() => ':---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`), ''].join('\n');
}

export function renderWorkspace(store) {
  return {
    'user_profile.md': renderProfile(store.profile),
    'resume_master.md': renderResume(store.resume),
    'voice_and_style.md': renderVoice(store.voice),
    'outreach_log.md': renderLog(store.targets),
  };
}

/**
 * One Markdown file with everything an agent needs: its instructions (`agent` maps file name → text) and the
 * four workspace files. Each file sits between BEGIN/END markers so it can be split apart again.
 */
export function renderBundle(store, agent = {}, { today = '', site = '' } = {}) {
  const files = { ...agent, ...renderWorkspace(store) };
  const order = [...AGENT_FILES, ...WORKSPACE_FILES].filter((f) => files[f]);
  return [
    '# Outreach agent workspace', '',
    `Exported from Outreach${site ? ` (${site})` : ''}${today ? ` on ${today}` : ''}. It holds the agent's instructions and the four workspace files the blueprint asks for.`, '',
    '- **Astra 6.2, or any agent with web search:** paste or upload this whole file as the master agent specification, then ask it to *"Find 5 recruiters near me for [role] and draft outreach."*',
    '- **Claude Code:** attach this file in a session on the site\'s repository and run `/recruiter-outreach Find 5 recruiters near me for [role]`.',
    '- Import the agent\'s answer back into Outreach (**Agent → Check agent output**) to verify each draft and track it.', '',
    ...order.flatMap((f) => [`<!-- BEGIN ${f} -->`, files[f].trim(), `<!-- END ${f} -->`, '']),
  ].join('\n');
}

// ---------------------------------------------------------------- reading

/** Splits a bundle back into files. A plain workspace file (no markers) comes back under the name its title implies. */
export function parseBundle(md) {
  const files = {};
  const text = String(md || '').replace(/\r\n?/g, '\n');
  for (const m of text.matchAll(/<!-- BEGIN ([\w.-]+) -->\n?([\s\S]*?)\n?<!-- END \1 -->/g)) files[m[1]] = m[2].trim();
  if (!Object.keys(files).length) {
    const title = (text.match(/^#\s+(.+)$/m) || [])[1] || '';
    const name = /profile/i.test(title) ? 'user_profile.md' : /resume|proof/i.test(title) ? 'resume_master.md'
      : /voice|style/i.test(title) ? 'voice_and_style.md' : /outreach|tracker|log/i.test(title) ? 'outreach_log.md' : '';
    if (name) files[name] = text.trim();
  }
  return files;
}

function bulletFields(md) {
  const out = new Map();
  for (const m of String(md || '').matchAll(/^\s*[-*]\s+\*\*(.+?):\*\*[ \t]*(.*)$/gm)) {
    out.set(m[1].trim().toLowerCase(), isPlaceholder(m[2]) && !/^short to medium/i.test(m[2]) ? '' : m[2].trim());
  }
  return out;
}

function sections(md) {
  const out = [];
  const parts = String(md || '').split(/^##\s+(.+)$/m);
  for (let i = 1; i < parts.length; i += 2) out.push({ title: parts[i].trim(), body: parts[i + 1] || '' });
  return out;
}

export function parseProfile(md) {
  const f = bulletFields(md);
  const get = (label) => f.get(label.toLowerCase()) || '';
  const p = Object.fromEntries(PROFILE_FIELDS.map(([k, label]) => [k, get(label)]));
  const arr = get('Work Arrangement').toLowerCase();
  p.arrangement = [/on[- ]?site|in[- ]office/.test(arr) && 'onsite', /hybrid/.test(arr) && 'hybrid', /remote/.test(arr) && 'remote'].filter(Boolean);
  return p;
}

export function parseResume(md) {
  const r = { valueProp: '', proofs: [], skills: '', history: '' };
  for (const { title, body } of sections(md)) {
    const text = body.trim();
    if (/value/i.test(title)) r.valueProp = isPlaceholder(text) ? '' : text;
    else if (/proof|achievement/i.test(title)) {
      for (const m of text.matchAll(/^\s*[-*]\s+(?:\*\*(.+?):\*\*\s*)?(.+)$/gm)) {
        if (isPlaceholder(m[1]) && m[1] !== undefined && isPlaceholder(m[2])) continue;
        if (isPlaceholder(m[2])) continue;
        r.proofs.push({ id: newId() + r.proofs.length, label: (m[1] || '').trim(), ...splitProof(m[2]) });
      }
    } else if (/skill/i.test(title)) {
      r.skills = text.split('\n').map((l) => l.replace(/^\s*[-*]\s+/, '').trim()).filter((l) => l && !isPlaceholder(l)).join('\n');
    } else if (/history|experience/i.test(title)) r.history = isPlaceholder(text) ? '' : text;
  }
  return r;
}

export function parseVoice(md) {
  const f = bulletFields(md);
  const v = Object.fromEntries(VOICE_FIELDS.map(([k, label]) => [k, f.get(label.toLowerCase()) || '']));
  v.signoff = v.signoff.replace(/^["“]|["”]$/g, '');
  const after = String(md || '').split(/\*\*Sample Writing[^\n]*\n/i)[1] || '';
  const lines = [];
  for (const l of after.split('\n')) {
    if (/^\s*>/.test(l)) lines.push(l.replace(/^\s*>\s?/, ''));
    else if (lines.length && l.trim()) break;
  }
  const sample = lines.join('\n').trim();
  v.samples = isPlaceholder(sample) ? '' : sample;
  return v;
}

/** Rows of an outreach_log.md table as targets (no drafts). The template's "Example Co" row is skipped. */
export function parseLog(md) {
  const rows = String(md || '').split('\n').filter((l) => /^\s*\|/.test(l));
  if (rows.length < 2) return [];
  const split = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim());
  const head = split(rows[0]).map((h) => h.toLowerCase());
  const col = (name) => head.findIndex((h) => h.startsWith(name));
  const idx = { date: col('date'), company: col('company'), name: col('recruiter'), title: col('role'), contact: col('email'),
    role: col('target'), status: col('status') };
  const out = [];
  for (const l of rows.slice(1)) {
    if (/^\s*\|\s*:?-{2,}/.test(l)) continue;
    const c = split(l);
    const get = (k) => (idx[k] >= 0 ? c[idx[k]] || '' : '');
    if (!get('company') || (get('company') === 'Example Co' && get('name') === 'Jane Doe')) continue;
    const label = get('status').toLowerCase();
    const status = (STATUSES.find((s) => s.label.toLowerCase() === label || s.id === label) || STATUSES[0]).id;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(get('date')) ? get('date') : '';
    out.push({
      company: get('company'), name: get('name'), title: get('title'), contact: get('contact'), role: get('role'), status, date,
      sentOn: status !== 'drafted' ? date : '', followedOn: status === 'followed-up' ? date : '',
    });
  }
  return out;
}

/** A full store from workspace files (any subset). */
export function workspaceFromFiles(files) {
  const raw = emptyStore();
  if (files['user_profile.md']) raw.profile = parseProfile(files['user_profile.md']);
  if (files['resume_master.md']) raw.resume = parseResume(files['resume_master.md']);
  if (files['voice_and_style.md']) raw.voice = parseVoice(files['voice_and_style.md']);
  if (files['outreach_log.md']) raw.targets = parseLog(files['outreach_log.md']);
  return cleanStore(raw);
}
