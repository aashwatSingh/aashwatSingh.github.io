// The blueprint's 6-Point Verification Rubric as code. Every draft (yours, the drafter's or an agent's) runs
// through verify(); a check passes only when every rule under it holds, and each failure says what to fix.
// The Day 4 follow-up is held to the same checks: grounding, voice, brevity (< 50 words) and a fresh angle.

import {
  countWords, paragraphs, sentences, normalize, urls, withoutUrls, keywords, overlap, isPlaceholder, escapeRe,
} from './text.js';
import { proofText, localCities, sourceText } from './store.js';
import { recentContact, DEDUPE_DAYS } from './log.js';

export const CHECKS = [
  { id: 'grounding', label: 'Factual Grounding' },
  { id: 'geo', label: 'Recruiter & Geo Accuracy' },
  { id: 'voice', label: 'Voice Authenticity' },
  { id: 'brevity', label: 'Brevity & Scannability' },
  { id: 'relevance', label: 'Relevance Bridge' },
  { id: 'cta', label: 'Low-Friction CTA' },
];

export const LIMITS = {
  bodyMin: 75, bodyMax: 125, followupMax: 49, followupSentences: 3, subjectMin: 3, subjectMax: 6,
  paragraphWords: 60, paragraphSentences: 3, sentenceWords: 30, ctaMinutes: 20, exclamations: 1,
};

// Phrases that make an email read like a template, an AI, or a plea. The first six are the blueprint's own.
export const BANNED = [
  ['I hope this email finds you well', 'cliché'],
  ['I am writing to express my interest', 'cliché'],
  ['passionate self-starter', 'cliché'],
  ['synergy', 'corporate fluff'],
  ['rockstar', 'cliché'],
  ['please find attached', 'cliché'],
  ['hope this message finds you', 'cliché'],
  ['hope this finds you', 'cliché'],
  ['hope you are doing well', 'cliché'],
  ["hope you're doing well", 'cliché'],
  ['hope all is well', 'cliché'],
  ['I am writing to', 'robotic opener'],
  ["I'm writing to", 'robotic opener'],
  ['express my interest', 'robotic opener'],
  ['I wanted to reach out', 'robotic opener'],
  ['I am reaching out to', 'robotic opener'],
  ['to whom it may concern', 'cliché'],
  ['dear sir or madam', 'cliché'],
  ['dear hiring manager', 'generic greeting'],
  ['synergies', 'corporate fluff'],
  ['rock star', 'cliché'],
  ['ninja', 'cliché'],
  ['self-starter', 'cliché'],
  ['go-getter', 'cliché'],
  ['team player', 'cliché'],
  ['results-driven', 'corporate fluff'],
  ['detail-oriented', 'corporate fluff'],
  ['proven track record', 'corporate fluff'],
  ['wealth of experience', 'corporate fluff'],
  ['think outside the box', 'cliché'],
  ['hit the ground running', 'cliché'],
  ['fast-paced environment', 'corporate fluff'],
  ['dynamic team', 'corporate fluff'],
  ['cutting-edge', 'corporate fluff'],
  ['game-changer', 'corporate fluff'],
  ['game changer', 'corporate fluff'],
  ['leverage my', 'corporate fluff'],
  ['delve', 'AI tell'],
  ['ever-evolving', 'AI tell'],
  ['in today\'s', 'AI tell'],
  ['a testament to', 'AI tell'],
  ['I am confident that', 'stiff'],
  ['would be a great fit', 'stiff'],
  ['perfect fit', 'stiff'],
  ['unique opportunity', 'corporate fluff'],
  ['esteemed', 'stiff'],
  ['thrilled', 'over the top'],
  ['excited to apply', 'stiff'],
  ['any opportunity', 'desperate'],
  ['any position', 'desperate'],
  ['any role', 'desperate'],
  ["I know you're busy", 'apologetic'],
  ['I know you are busy', 'apologetic'],
  ['sorry to bother', 'apologetic'],
  ['sorry to bug', 'apologetic'],
  ['grateful for any', 'desperate'],
  ['please consider me', 'desperate'],
  ['give me a chance', 'desperate'],
  ['I will do anything', 'desperate'],
  ["I'll do anything", 'desperate'],
  ['at your earliest convenience', 'stiff'],
  ['bumping this', 'empty follow-up'],
  ['bump this', 'empty follow-up'],
  ['top of your inbox', 'empty follow-up'],
  ['circling back', 'empty follow-up'],
  ['just following up', 'empty follow-up'],
  ['just checking in', 'empty follow-up'],
  ['following up on my previous', 'empty follow-up'],
  ['per my last email', 'empty follow-up'],
  ['did you get a chance', 'empty follow-up'],
  ['as an AI', 'AI tell'],
  ['language model', 'AI tell'],
];

const phraseRe = (p) => new RegExp(`(?<![\\w-])${escapeRe(p).replace(/'/g, "['’]").replace(/\s+/g, '\\s+')}(?![\\w-])`, 'i');
const BANNED_RE = BANNED.map(([phrase, why]) => ({ phrase, why, re: phraseRe(phrase) }));

/** Banned phrases found in a text. Longer phrases hide the shorter ones inside them. */
export function bannedIn(text) {
  const hits = BANNED_RE.filter((b) => b.re.test(text));
  return hits.filter((h) => !hits.some((o) => o !== h && o.phrase.length > h.phrase.length && phraseRe(h.phrase).test(o.phrase)));
}

// Tools and technologies, with their aliases. An email may name one only if the resume (or the job's own
// context) names it too. Words that are also plain English (rest, spring, swift, express, excel, go) are left out.
export const TECH = [
  ['python'], ['java'], ['javascript', 'js'], ['typescript'], ['c++', 'cpp'], ['c#', 'csharp'], ['golang'], ['kotlin'], ['scala'],
  ['php'], ['ruby on rails', 'rails'], ['sql'], ['nosql'], ['postgresql', 'postgres'], ['mysql'], ['sql server'], ['mongodb', 'mongo'],
  ['redis'], ['kafka'], ['spark', 'pyspark'], ['hadoop'], ['airflow'], ['dbt'], ['snowflake'], ['bigquery'], ['databricks'],
  ['tableau'], ['power bi'], ['looker'], ['alteryx'], ['sas'], ['spss'], ['stata'], ['matlab'], ['react', 'react.js', 'reactjs'],
  ['react native'], ['angular'], ['vue', 'vue.js'], ['next.js', 'nextjs'], ['node.js', 'nodejs'], ['django'], ['flask'], ['fastapi'],
  ['spring boot'], ['.net', 'asp.net'], ['graphql'], ['grpc'], ['aws', 'amazon web services'], ['azure'], ['gcp', 'google cloud'],
  ['docker'], ['kubernetes', 'k8s'], ['terraform'], ['ansible'], ['jenkins'], ['github actions'], ['ci/cd'], ['linux'], ['git'],
  ['pytorch'], ['tensorflow'], ['scikit-learn', 'sklearn'], ['pandas'], ['numpy'], ['keras'], ['opencv'], ['langchain'], ['llm', 'llms'],
  ['rag'], ['nlp'], ['computer vision'], ['machine learning'], ['deep learning'], ['figma'], ['jira'], ['salesforce'], ['servicenow'],
  ['workday'], ['hubspot'], ['solidity'], ['unreal engine'], ['ros'], ['verilog'], ['vhdl'], ['fpga'], ['arduino'], ['raspberry pi'],
  ['cuda'], ['elasticsearch'], ['rabbitmq'], ['microservices'], ['serverless'], ['aws lambda'], ['dynamodb'], ['firebase'],
  ['supabase'], ['nginx'], ['html'], ['css'], ['tailwind'], ['redux'], ['jest'], ['cypress'], ['selenium'], ['playwright'], ['junit'],
  ['pytest'], ['oauth'], ['websockets', 'websocket'], ['ios'], ['android'], ['flutter'], ['swiftui'], ['xcode'], ['autocad'],
  ['solidworks'], ['ansys'], ['labview'], ['six sigma'], ['power automate'], ['powerapps'], ['google analytics'], ['a/b testing'],
];
const techRe = (alias) => new RegExp(`(?<![\\w+#.])${escapeRe(alias)}(?![\\w+#]|\\.[a-z])`, 'i');
const TECH_RE = TECH.map((aliases) => ({ name: aliases[0], res: aliases.map(techRe) }));

/** Tools named in a text: one entry per tool, as the text spells it. */
export function techIn(text) {
  const out = [];
  for (const t of TECH_RE) {
    for (const re of t.res) {
      const m = String(text || '').match(re);
      if (m) { out.push({ name: t.name, text: m[0], res: t.res }); break; }
    }
  }
  return out;
}

// ---------------------------------------------------------------- numbers

const NUM_RE = /(?<![\w.$])\$?\d+(?:[.,]\d+)*(?:\s?(?:%|percent\b|x\b|×|k\b|m\b|mm\b|bn?\b|\+))?/gi;
const MONTH_BEFORE = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*$/i;
const TIME_AFTER = /^\s?-?\s?(?:minutes?|mins?|hours?|hrs?|h\b|am\b|pm\b|a\.m|p\.m|:\d)/i;

const canon = (n) => n.replace(/[$,\s]/g, '').replace(/(%|percent|x|×|k|m|mm|bn?|\+)$/i, '').replace(/\.0+$/, '');

/** Numbers that read as claims (metrics, counts, money). Call lengths, clock times and dates are not claims. */
export function numberClaims(text, { years = [] } = {}) {
  const flat = withoutUrls(text);
  const out = [];
  for (const m of flat.matchAll(NUM_RE)) {
    const before = flat.slice(Math.max(0, m.index - 12), m.index);
    const after = flat.slice(m.index + m[0].length, m.index + m[0].length + 10);
    if (TIME_AFTER.test(after) || MONTH_BEFORE.test(before)) continue;
    const c = canon(m[0]);
    if (years.includes(c)) continue;
    out.push({ text: m[0].trim(), value: c });
  }
  return out;
}

function numberSet(text) {
  return new Set(numberClaims(text).map((n) => n.value));
}

// ---------------------------------------------------------------- organisations named in first-person claims

const ORG_RE = /\b(?:at|At)\s+((?:the\s+|The\s+)?[A-Z][\w&.'’-]*(?:\s+(?:[A-Z][\w&.'’-]*|&|of|for|and))*)/g;
const NOT_ORG = /^(?:the|a|an|i|my|your|our|this|that|night|noon|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|first|least|most|all|once|times|home|work|school)$/i;

function orgClaims(text) {
  const out = [];
  for (const s of sentences(withoutUrls(text))) {
    if (!/\b(I|I'm|I’m|I've|I’ve|I'd|I’d|my|me)\b/.test(s)) continue;
    for (const m of s.matchAll(ORG_RE)) {
      const org = m[1].replace(/^(the|The)\s+/, '').replace(/(?:\s+(?:of|for|and|&))+$/, '').replace(/['’]s$/, '').replace(/[.,]$/, '').trim();
      if (!org || NOT_ORG.test(org.split(/\s+/)[0])) continue;
      out.push(org);
    }
  }
  return out;
}

// ---------------------------------------------------------------- contacts

const EMAIL_RE = /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g;
const LINKEDIN_RE = /\b(?:https?:\/\/)?(?:[\w-]+\.)?linkedin\.com\/in\/[\w%-]+\/?/gi;
export const GENERIC_INBOX = new Set(['info', 'careers', 'career', 'jobs', 'job', 'hr', 'recruiting', 'recruiter', 'recruitment',
  'talent', 'hiring', 'hello', 'hi', 'contact', 'admin', 'team', 'support', 'people', 'apply', 'applications', 'resumes', 'resume',
  'staffing', 'office', 'help', 'noreply', 'donotreply', 'mail', 'general', 'inquiries', 'enquiries', 'humanresources', 'internships']);
const TITLE_RE = /recruit|talent|acquisition|sourc|people|\bhr\b|human resources|hiring|manager|director|lead|head|\bvp\b|vice president|founder|\bcto\b|\bceo\b|\bcoo\b|chief|partner|principal|engineer|supervisor|university|campus|early career/i;
const COMPANY_FILLER = new Set(['inc', 'llc', 'ltd', 'corp', 'corporation', 'co', 'company', 'the', 'group', 'holdings', 'technologies',
  'technology', 'tech', 'labs', 'lab', 'systems', 'solutions', 'services', 'global', 'international', 'of', 'and', 'na', 'usa', 'us']);

export const emailsIn = (text) => String(text || '').match(EMAIL_RE) || [];
export const linkedinsIn = (text) => String(text || '').match(LINKEDIN_RE) || [];

function companyTokens(company) {
  return String(company || '').toLowerCase().replace(/[^a-z0-9& ]+/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !COMPANY_FILLER.has(w));
}

/** Does this email's domain plausibly belong to the company? (acme.com for Acme Corp, ti.com for Texas Instruments.) */
export function domainMatches(email, company) {
  const domain = email.split('@')[1].toLowerCase();
  const labels = domain.split('.');
  const main = labels.length > 1 ? labels[labels.length - 2] : labels[0];
  const squash = String(company || '').toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '');
  const tokens = companyTokens(company);
  const words = String(company || '').split(/[\s-]+/).filter((w) => /^[A-Za-z]/.test(w) && !COMPANY_FILLER.has(w.toLowerCase()));
  const initials = words.map((w) => w[0].toLowerCase()).join('');
  return tokens.some((t) => domain.includes(t)) || (main.length >= 3 && squash.includes(main)) || (initials.length >= 2 && main === initials);
}

export function mentionsCompany(text, company) {
  const t = String(text || '').toLowerCase();
  const c = String(company || '').toLowerCase().trim();
  if (c && t.includes(c)) return true;
  const tokens = companyTokens(company);
  return tokens.length > 0 && new RegExp(`\\b${escapeRe(tokens[0])}`, 'i').test(t);
}

const cityIn = (location, city) => new RegExp(`(?<![a-z])${escapeRe(city)}(?![a-z])`, 'i').test(location);

// ---------------------------------------------------------------- the sign-off

const SIGNOFF_RE = /^(best|best regards|thanks|thank you|thanks so much|many thanks|cheers|regards|kind regards|warm regards|warmly|sincerely|talk soon|all the best|appreciate it|appreciate your time)[,.!]?$/i;

/** Pulls a trailing sign-off ("Best,\nName\nlink") off a body. */
export function splitSignoff(text) {
  const paras = String(text || '').trim().split(/\n\s*\n/);
  const last = (paras[paras.length - 1] || '').trim().split('\n').map((l) => l.trim().replace(/\s{2,}$/, ''));
  if (paras.length > 1 && SIGNOFF_RE.test(last[0])) {
    return { body: paras.slice(0, -1).join('\n\n').trim(), signoff: last[0], signature: last.slice(1).join('\n').trim() };
  }
  // A sign-off glued to the end of the last paragraph by single newlines.
  const lines = String(text || '').trim().split('\n');
  for (let i = lines.length - 1; i > 0 && i >= lines.length - 4; i--) {
    if (SIGNOFF_RE.test(lines[i].trim())) {
      return { body: lines.slice(0, i).join('\n').trim(), signoff: lines[i].trim(), signature: lines.slice(i + 1).join('\n').trim() };
    }
  }
  return { body: String(text || '').trim(), signoff: '', signature: '' };
}

// ---------------------------------------------------------------- proof points

/** The resume proof point a target uses: chosen by id, or matched from the bullet an agent quoted. */
export function resolveProof(target, resume) {
  if (target.proofId) {
    const p = resume.proofs.find((x) => x.id === target.proofId);
    if (p) return p;
  }
  const quoted = normalize(String(target.proofText || '').replace(/^\*\*[^*]+:\*\*\s*/, '').replace(/^[^:]{1,60}:\s+(?=[A-Z])/, ''));
  if (!quoted) return null;
  return resume.proofs.find((p) => {
    const text = normalize(proofText(p));
    return text && (text === quoted || (quoted.length >= 20 && (text.includes(quoted) || quoted.includes(text))));
  }) || null;
}

/** Does the text carry this proof point (its number, or enough of its words)? */
export function usesProof(text, proof) {
  if (!proof) return false;
  const all = `${proof.label} ${proofText(proof)}`;
  const nums = numberSet(all);
  const textNums = numberSet(text);
  if ([...nums].some((n) => textNums.has(n))) return true;
  const kw = keywords(all);
  const hit = overlap(kw, keywords(text)).length;
  return hit >= 3 || (kw.size > 0 && hit / kw.size >= 0.4);
}

// ---------------------------------------------------------------- the checks

const result = (id, notes) => ({ ...CHECKS.find((c) => c.id === id), pass: notes.length === 0, notes });
const quote = (s) => `“${s}”`;

function grounding(t, store, ctx) {
  const notes = [];
  const source = sourceText(store);
  const context = [t.company, t.role, t.need, t.trigger, t.location, t.name, t.title].join('\n');
  const years = [String(+ctx.today.slice(0, 4)), String(+ctx.today.slice(0, 4) + 1)];
  const allowed = new Set([...numberSet(source), ...numberSet(context)]);
  const parts = [['email', `${t.subject}\n${t.body}`], ['follow-up', t.followup]];
  for (const [where, text] of parts) {
    if (!text) continue;
    const bad = [...new Set(numberClaims(text, { years }).filter((n) => !allowed.has(n.value)).map((n) => n.text))];
    if (bad.length) notes.push(`The ${where} says ${bad.map(quote).join(', ')}, which isn't in your resume or the company context.`);
    const tech = techIn(withoutUrls(text)).filter((x) => !x.res.some((re) => re.test(source) || re.test(context)));
    if (tech.length) notes.push(`The ${where} names ${tech.map((x) => quote(x.text)).join(', ')}, which your resume doesn't.`);
    const skip = [t.company, t.name, ...localCities(store.profile), t.location].join(' ').toLowerCase();
    const orgs = orgClaims(text).filter((org) => {
      const o = org.toLowerCase();
      if (source.toLowerCase().includes(o)) return false;
      return !o.split(/\s+/).some((w) => w.length >= 3 && skip.includes(w));
    });
    if (orgs.length) notes.push(`The ${where} mentions ${orgs.map((o) => quote(`at ${o}`)).join(', ')}, which isn't in your resume.`);
  }
  if (t.proofText && !resolveProof(t, store.resume)) {
    notes.push('The proof point used isn’t a bullet in resume_master.md. Quote one exactly.');
  }
  return result('grounding', notes);
}

function geo(t, store) {
  const notes = [];
  if (isPlaceholder(t.name)) notes.push('No contact name. Find a specific recruiter or hiring manager.');
  if (isPlaceholder(t.title)) notes.push('No title for the contact.');
  else if (!TITLE_RE.test(t.title)) notes.push(`${quote(t.title)} doesn’t look like a recruiter or a hiring manager.`);
  const emails = emailsIn(t.contact);
  const profiles = linkedinsIn(t.contact);
  if (!emails.length && !profiles.length) notes.push('Add a work email or a LinkedIn profile URL for the contact.');
  for (const e of emails) {
    const local = e.split('@')[0].toLowerCase().replace(/[^a-z]/g, '');
    if (GENERIC_INBOX.has(local)) notes.push(`${e} is a shared inbox. Find a person instead.`);
    else if (!t.verified && !domainMatches(e, t.company)) {
      notes.push(`${e} isn’t on a ${t.company} domain. Check it, then tick “I checked they work there now”.`);
    }
  }
  const sources = [...urls(`${t.source} ${t.trigger}`), ...profiles];
  if (!t.verified && !sources.length) {
    notes.push('No source to check against: add the job posting, a news link or their LinkedIn profile.');
  }
  const local = localCities(store.profile);
  const remoteOk = store.profile.arrangement.includes('remote') && /\bremote\b/i.test(t.location);
  if (isPlaceholder(t.location)) notes.push('No location for this company.');
  else if (!local.length) notes.push('Add your location and the cities that count as local (Workspace → Profile).');
  else if (!remoteOk && !local.some((c) => cityIn(t.location, c))) {
    notes.push(`${t.location} isn’t in your target area (${local.slice(0, 6).map((c) => c.replace(/\b\w/g, (x) => x.toUpperCase())).join(', ')}${local.length > 6 ? '…' : ''}).`);
  }
  return result('geo', notes);
}

function voice(t, store) {
  const notes = [];
  for (const [where, text] of [['subject', t.subject], ['email', t.body], ['follow-up', t.followup]]) {
    const hits = bannedIn(text || '');
    if (hits.length) notes.push(`Cut from the ${where}: ${hits.map((h) => `${quote(h.phrase)} (${h.why})`).join(', ')}.`);
  }
  if (t.body && !/\b(I|I'm|I’m|I've|I’ve|I'd|I’d|my|me)\b/.test(t.body)) notes.push('Write as yourself: the email never says “I”.');
  const long = sentences(withoutUrls(t.body)).filter((s) => countWords(s) > LIMITS.sentenceWords);
  if (long.length) notes.push(`Split ${long.length === 1 ? 'a sentence' : `${long.length} sentences`} over ${LIMITS.sentenceWords} words: ${quote(`${long[0].split(/\s+/).slice(0, 8).join(' ')}…`)}`);
  const bangs = (`${t.body}\n${t.followup}`.match(/!/g) || []).length;
  if (bangs > LIMITS.exclamations) notes.push(`${bangs} exclamation marks. Keep it to one at most.`);
  const want = normalize(store.voice.signoff).replace(/[,!]$/, '');
  const got = normalize(t.signoff).replace(/[,!]$/, '');
  if (want && got && want !== got) notes.push(`Sign off with ${quote(store.voice.signoff)}, your preference, not ${quote(t.signoff)}.`);
  return result('voice', notes);
}

function brevity(t) {
  const notes = [];
  const words = countWords(t.body);
  if (words < LIMITS.bodyMin || words > LIMITS.bodyMax) {
    notes.push(`The email is ${words} words; keep it between ${LIMITS.bodyMin} and ${LIMITS.bodyMax}.`);
  }
  paragraphs(t.body).forEach((p, i) => {
    const w = countWords(p);
    const s = sentences(p).length;
    if (w > LIMITS.paragraphWords || s > LIMITS.paragraphSentences) {
      notes.push(`Paragraph ${i + 1} is ${w} words and ${s} sentences; break it up (2–3 lines on a phone).`);
    }
  });
  const sw = countWords(t.subject);
  if (!t.subject.trim()) notes.push('No subject line.');
  else {
    if (sw < LIMITS.subjectMin || sw > LIMITS.subjectMax) notes.push(`The subject is ${sw} words; use ${LIMITS.subjectMin}–${LIMITS.subjectMax}.`);
    if (/!|\b(re|fwd?):/i.test(t.subject)) notes.push('No exclamation marks or fake “Re:”/“Fwd:” in the subject.');
    if (/\b[A-Z]{6,}\b/.test(t.subject)) notes.push('No shouting (ALL CAPS) in the subject.');
  }
  if (!t.followup.trim()) notes.push('Write the Day 4 follow-up.');
  else {
    const fw = countWords(t.followup);
    if (fw > LIMITS.followupMax) notes.push(`The follow-up is ${fw} words; keep it under 50.`);
    if (sentences(t.followup).length > LIMITS.followupSentences) notes.push('Keep the follow-up to 2–3 sentences.');
  }
  return result('brevity', notes);
}

function relevance(t, store, proof) {
  const notes = [];
  if (!mentionsCompany(t.body, t.company)) notes.push(`Name ${t.company} in the email.`);
  const need = keywords([t.role, t.need, withoutUrls(t.trigger)].join(' '));
  for (const w of keywords(t.company)) need.delete(w);
  if (!need.size) notes.push('Add the role or what the team is working on, so the email can tie to it.');
  else if (!overlap(need, keywords(t.body)).length) notes.push('Point at the specific role, team or news; the email doesn’t mention any of it.');
  const used = proof ? usesProof(t.body, proof) : store.resume.proofs.some((p) => usesProof(t.body, p));
  if (!store.resume.proofs.length) notes.push('Add proof points to your resume (Workspace → Proof bank).');
  else if (!used) notes.push(proof ? `Use the proof point: ${quote(proof.label || proof.action)} with its result.` : 'Use a concrete result from your proof bank.');
  if (t.followup.trim()) {
    const fresh = urls(t.followup).length > 0
      || numberClaims(t.followup).some((n) => !numberSet(t.body).has(n.value))
      || store.resume.proofs.some((p) => p !== proof && usesProof(t.followup, p) && !usesProof(t.body, p));
    if (!fresh) notes.push('The follow-up needs a fresh angle: a link to a project, or a second result.');
  }
  return result('relevance', notes);
}

function cta(t) {
  const notes = [];
  const paras = paragraphs(t.body);
  const last = paras[paras.length - 1] || '';
  const ss = sentences(last);
  const end = ss[ss.length - 1] || '';
  if (!end.endsWith('?')) notes.push('End with a question, like “Open to a quick 10-minute chat next week?”');
  const qs = (last.match(/\?/g) || []).length;
  if (qs > 1) notes.push(`The close asks ${qs} questions; ask one.`);
  if (/\b(interview me|(schedule|set up|book|arrange|grant|give me) (an|the) interview|call me|I expect|I look forward to (hearing|your)|looking forward to (hearing|your reply|your response)|let me know when|you can reach me)\b/i.test(last)) {
    notes.push('Ask for a short chat, not an interview or a reply by a deadline.');
  }
  for (const m of last.matchAll(/(\d+)\s?-?\s?(?:minutes?|mins?)/gi)) {
    if (+m[1] > LIMITS.ctaMinutes) notes.push(`${m[1]} minutes is a big ask; offer ${LIMITS.ctaMinutes} or less.`);
  }
  if (/\b(\d+)\s?-?\s?(?:hours?|hrs?)\b/i.test(last)) notes.push('An hour is a big ask; offer 10–15 minutes.');
  return result('cta', notes);
}

/**
 * Runs the six checks on one target's email and follow-up.
 * `ctx.today` (YYYY-MM-DD) and `ctx.targets` (everything in the log) power the 30-day rule, reported as a warning.
 */
export function verify(target, store, ctx = {}) {
  const today = ctx.today || new Date().toISOString().slice(0, 10);
  const split = splitSignoff(target.body);
  const t = {
    ...target, body: split.body, signoff: target.signoff || split.signoff,
    subject: String(target.subject || '').replace(/^\*\*subject:\*\*\s*|^subject:\s*/i, '').trim(), followup: String(target.followup || ''),
  };
  const proof = resolveProof(t, store.resume);
  const checks = [
    grounding(t, store, { today }), geo(t, store), voice(t, store), brevity(t), relevance(t, store, proof), cta(t),
  ];
  const warnings = [];
  const prior = ctx.targets ? recentContact(ctx.targets, t, today) : null;
  if (prior) warnings.push(`${prior.company} was already emailed on ${prior.sentOn} (${prior.name || 'someone'}). The blueprint skips companies contacted in the last ${DEDUPE_DAYS} days.`);
  return {
    checks, pass: checks.every((c) => c.pass), passed: checks.filter((c) => c.pass).length,
    words: countWords(t.body), followupWords: countWords(t.followup), warnings, proof,
  };
}
