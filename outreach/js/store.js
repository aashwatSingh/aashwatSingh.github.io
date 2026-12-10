// Outreach's data: one JSON document in localStorage, checked field by field on the way in.
// It holds the four workspace files from the blueprint (profile, resume, voice, log) plus each target's drafts.

export const STORE_KEY = 'outreach:v1';

export const STATUSES = [
  { id: 'drafted', label: 'Drafted' },
  { id: 'sent', label: 'Sent' },
  { id: 'followed-up', label: 'Followed up' },
  { id: 'replied', label: 'Replied' },
  { id: 'call', label: 'Call booked' },
  { id: 'no-reply', label: 'No response' },
  { id: 'closed', label: 'Closed' },
];
export const STATUS_IDS = STATUSES.map((s) => s.id);
export const ARRANGEMENTS = [
  { id: 'onsite', label: 'On-site' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'remote', label: 'Remote' },
];

const ID_RE = /^[\w-]{1,40}$/;
const isId = (v) => typeof v === 'string' && ID_RE.test(v);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, max = 300) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, max) : '');
const line = (v, max = 300) => str(v, max).replace(/\s*\n\s*/g, ' ').trim();
const day = (v) => (typeof v === 'string' && DAY_RE.test(v) ? v : '');
const iso = (v) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? v.slice(0, 40) : '');
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function emptyProfile() {
  return { name: '', location: '', radius: '', area: '', arrangement: [], titles: '', industries: '', size: '', links: '', availability: '' };
}
export function emptyResume() {
  return { valueProp: '', proofs: [], skills: '', history: '' };
}
export function emptyVoice() {
  return { tone: '', structure: 'Short to medium sentences. Conversational, not academic.', signoff: 'Best,', samples: '' };
}
export function emptyStore() {
  return { version: 1, sample: false, profile: emptyProfile(), resume: emptyResume(), voice: emptyVoice(), targets: [] };
}

export function cleanProfile(p) {
  const d = emptyProfile();
  if (!p || typeof p !== 'object') return d;
  const arr = Array.isArray(p.arrangement) ? p.arrangement : [];
  return {
    name: line(p.name, 80), location: line(p.location, 120), radius: line(p.radius, 200), area: line(p.area, 600),
    arrangement: ARRANGEMENTS.map((a) => a.id).filter((id) => arr.includes(id)),
    titles: line(p.titles, 300), industries: line(p.industries, 300), size: line(p.size, 200),
    links: line(p.links, 600), availability: line(p.availability, 200),
  };
}

export function cleanProof(x) {
  if (!x || typeof x !== 'object') return null;
  const p = {
    id: isId(x.id) ? x.id : newId(), label: line(x.label, 80), action: line(x.action, 400),
    result: line(x.result, 300), tools: line(x.tools, 200),
  };
  return p.label || p.action || p.result ? p : null;
}

export function cleanResume(r) {
  const d = emptyResume();
  if (!r || typeof r !== 'object') return d;
  const ids = new Set();
  return {
    valueProp: str(r.valueProp, 600).trim(),
    proofs: list(r.proofs, 30).map(cleanProof).filter((p) => p && !ids.has(p.id) && ids.add(p.id)),
    skills: str(r.skills, 3000).trim(),
    history: str(r.history, 20000).trim(),
  };
}

export function cleanVoice(v) {
  const d = emptyVoice();
  if (!v || typeof v !== 'object') return d;
  return {
    tone: line(v.tone, 300),
    structure: typeof v.structure === 'string' ? line(v.structure, 300) : d.structure,
    signoff: typeof v.signoff === 'string' ? line(v.signoff, 40) : d.signoff,
    samples: str(v.samples, 6000).trim(),
  };
}

export function cleanTarget(t) {
  if (!t || typeof t !== 'object') return null;
  const company = line(t.company, 100);
  if (!company) return null;
  const status = STATUS_IDS.includes(t.status) ? t.status : 'drafted';
  return {
    id: isId(t.id) ? t.id : newId(), company,
    name: line(t.name, 80), title: line(t.title, 120), location: line(t.location, 120), contact: line(t.contact, 300),
    trigger: str(t.trigger, 1000).trim(), source: line(t.source, 600), role: line(t.role, 150), need: str(t.need, 1500).trim(),
    proofId: isId(t.proofId) ? t.proofId : '', proofText: line(t.proofText, 600),
    subject: line(t.subject, 200), body: str(t.body, 5000).trim(), followup: str(t.followup, 2000).trim(),
    signoff: line(t.signoff, 40), signature: str(t.signature, 300).trim(),
    verified: t.verified === true, status,
    sentOn: day(t.sentOn), followedOn: day(t.followedOn), date: day(t.date),
    notes: str(t.notes, 2000), agentScore: line(t.agentScore, 300),
    created: iso(t.created) || new Date().toISOString(), updated: iso(t.updated) || new Date().toISOString(),
  };
}

/** A complete, valid store from anything (a saved document, an import file, garbage). */
export function cleanStore(raw) {
  const s = emptyStore();
  if (!raw || typeof raw !== 'object') return s;
  s.sample = raw.sample === true;
  s.profile = cleanProfile(raw.profile);
  s.resume = cleanResume(raw.resume);
  s.voice = cleanVoice(raw.voice);
  const ids = new Set();
  s.targets = list(raw.targets, 3000).map(cleanTarget).filter((t) => t && !ids.has(t.id) && ids.add(t.id));
  return s;
}

// ---------------------------------------------------------------- proof points

/** A proof point as one sentence, in the blueprint's "[Action] resulting in [Metric] using [Tool]." shape. */
export function proofText(p) {
  if (!p) return '';
  let s = p.action || '';
  if (p.result) s += `${s ? ' resulting in ' : ''}${p.result}`;
  if (p.tools) s += `${s ? ' using ' : ''}${p.tools}`;
  s = s.trim();
  return s && !/[.!?]$/.test(s) ? `${s}.` : s;
}

/** The exact bullet as it appears in resume_master.md (without the leading "- "). */
export function proofLine(p) {
  const text = proofText(p);
  return p.label ? `**${p.label}:** ${text}` : text;
}

/** Splits "X resulting in Y using Z." back into its parts. Free-form bullets keep everything in action. */
export function splitProof(text) {
  const s = String(text || '').trim().replace(/\.$/, '');
  const m = s.match(/^(.*?)\s+resulting in\s+(.*?)(?:\s+using\s+(.*))?$/i);
  if (m) return { action: m[1].trim(), result: m[2].trim(), tools: (m[3] || '').trim() };
  return { action: s, result: '', tools: '' };
}

/** The first city named in a location like "Richardson, TX 75080". */
export function cityOf(location) {
  return String(location || '').split(/[,(·|/]/)[0].replace(/\b\d{5}\b/, '').trim();
}

/** The cities that count as local: the user's own city plus the list they gave. Lowercase. */
export function localCities(profile) {
  const names = [cityOf(profile.location), ...String(profile.area || '').split(/[,;\n]/)].map((c) => c.trim().toLowerCase())
    .map((c) => c.replace(/\s+(tx|texas|ca|ny|wa|il|ga|fl|ma|co|nc|va|az|or|pa|oh|mi|mn|nj)$/i, '').trim())
    .filter((c) => c && !/\[/.test(c));
  return [...new Set(names)];
}

/** Every text the user has said about themselves: what a claim in an email must trace to. */
export function sourceText(store) {
  const { profile, resume } = store;
  return [
    profile.name, profile.location, profile.titles, profile.industries, profile.links, profile.availability,
    resume.valueProp, ...resume.proofs.map((p) => `${p.label} ${proofText(p)}`), resume.skills, resume.history,
  ].join('\n');
}

/** What's still missing before the agent (or the drafter) can do good work. */
export function readiness(store) {
  const { profile, resume, voice } = store;
  const missing = [];
  if (!profile.name) missing.push('your name');
  if (!profile.location) missing.push('your location');
  if (!profile.area && !profile.radius) missing.push('your target area');
  if (!profile.titles) missing.push('target job titles');
  if (!resume.proofs.some((p) => p.result)) missing.push('at least one proof point with a result');
  if (!resume.history) missing.push('your work history');
  if (!voice.signoff) missing.push('a sign-off');
  return { ready: missing.length === 0, missing };
}
