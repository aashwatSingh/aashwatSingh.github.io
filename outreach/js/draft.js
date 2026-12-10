// Phase 3 (relevance mapping) and a first draft of Phases 4 and 5 from the blueprint's 4-part framework.
// The drafts are scaffolds in plain first person: edit them into your own voice before sending.

import { keywords, overlap, article, lowerFirst, countWords, urls } from './text.js';
import { proofText, cityOf } from './store.js';
import { techIn } from './rubric.js';

/** Proof points ranked by how well they answer what the company needs right now. */
export function rankProofs(resume, target) {
  const needText = [target.role, target.need, target.trigger].join(' ');
  const need = keywords(needText);
  const needTech = new Set(techIn(needText).map((x) => x.name));
  return resume.proofs.map((proof) => {
    const all = `${proof.label} ${proofText(proof)}`;
    const matches = overlap(keywords(all), need);
    const tech = techIn(all).filter((x) => needTech.has(x.name));
    return { proof, score: matches.length + tech.length * 2 + (proof.result ? 0.5 : 0), matches };
  }).sort((a, b) => b.score - a.score);
}

/** "I'm based right here in Plano" or "I'm based in Richardson, a short drive from your Plano office". */
export function localAnchor(profile, target) {
  const home = cityOf(profile.location);
  const there = cityOf(target.location);
  if (!home || /remote/i.test(target.location || '')) return '';
  if (!there || home.toLowerCase() === there.toLowerCase()) return `I'm based right here in ${home}`;
  return `I'm based in ${home}, a short drive from your ${there} office`;
}

const ABBREV = [[/\bsoftware (development )?engineer(ing)?\b/i, 'SWE'], [/\bproduct manager\b/i, 'PM'],
  [/\bmachine learning\b/i, 'ML'], [/\bfull[- ]stack\b/i, 'Full-stack'], [/\bengineer(ing)?\b/i, 'Eng']];

function shortRole(role) {
  let r = String(role || '').replace(/\s*\([^)]*\)/g, '').trim();
  for (const [re, short] of ABBREV) {
    if (countWords(r) <= 2) break;
    r = r.replace(re, short);
  }
  return r.replace(/\bIntern\b/, 'intern');
}

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const clean = (s) => String(s || '').trim().replace(/[.\s]+$/, '');

/** A 3–6 word subject: "[Role] ([City]) — [Skill]", falling back to "[Role] — [Company]". */
export function composeSubject(store, target, proof) {
  const role = shortRole(target.role || String(store.profile.titles).split(/[,;]/)[0]) || 'Intern';
  const home = cityOf(store.profile.location);
  const skill = clean((proof && (String(proof.tools).split(/[,;/]| and /)[0] || proof.label)) || '');
  const options = [
    home && skill ? `${role} (${home}) — ${skill}` : '',
    skill ? `${role} — ${skill}` : '',
    `${role} — ${target.company}`,
    `${role.split(/\s+/).slice(0, 3).join(' ')} — ${target.company.split(/\s+/)[0]}`,
  ].filter(Boolean);
  return options.find((s) => { const n = countWords(s); return n >= 3 && n <= 6; }) || options[options.length - 1];
}

/** "I built X with Y, which led to Z." */
export function proofSentence(proof) {
  if (!proof) return '';
  let action = clean(proof.action || proof.label);
  action = /^I\b/.test(action) ? action.replace(/^I\s+/, '') : lowerFirst(action);
  const tools = clean(proof.tools);
  const result = clean(proof.result);
  const withTools = tools && !action.toLowerCase().includes(tools.toLowerCase()) ? ` with ${tools}` : '';
  return `I ${action}${withTools}${result ? `, which led to ${result}` : ''}.`;
}

/** The initial cold email: greeting, hook with a local anchor, one proof, one low-friction question. */
export function composeEmail(store, target, proof) {
  const { profile, resume } = store;
  const role = target.role || String(profile.titles).split(/[,;]/)[0].trim();
  const need = clean(target.need);
  const shortNeed = need && countWords(need) <= 10 ? lowerFirst(need) : '';
  const first = firstName(target.name);
  const hook = role
    ? `I saw ${target.company} is hiring ${article(role)} ${role}${shortNeed ? ` to work on ${shortNeed}` : ''}.`
    : `I've been following what ${target.company} is building${shortNeed ? ` with ${shortNeed}` : ''}.`;
  const anchor = localAnchor(profile, target);
  const intro = [hook, anchor ? `${anchor}.` : ''].filter(Boolean).join(' ');
  const proofPara = [
    proofSentence(proof),
    shortNeed ? `That's close to the ${shortNeed} work your team is doing.` : `I'd like to do that kind of work at ${target.company}.`,
  ].filter(Boolean).join(' ');
  const ask = 'Open to a quick 10-minute chat next week to see if my background fits what your team is building?';
  const paras = [first ? `Hi ${first},` : 'Hi,', intro, proofPara, ask];
  // Too short for the 75-word floor: add the one-line value proposition, if it is short.
  const vp = clean(resume.valueProp);
  if (countWords(paras.join(' ')) < 75 && vp && countWords(vp) <= 28) paras.splice(3, 0, `${vp}.`);
  return paras.join('\n\n');
}

/** The Day 4 follow-up: under 50 words, with something new (a second result or a link), never "bumping this". */
export function composeFollowup(store, target, proof) {
  const first = firstName(target.name);
  const hi = first ? `Hi ${first}, ` : '';
  const other = store.resume.proofs.find((p) => p !== proof && p.id !== (proof && proof.id) && p.result);
  const link = urls(store.profile.links).sort((a, b) => /github|portfolio|\.dev|\.io/i.test(b) - /github|portfolio|\.dev|\.io/i.test(a))[0] || '';
  const tries = [];
  if (other) {
    const s = proofSentence(other).replace(/^I /, 'I also ');
    if (target.role) tries.push(`${hi}one more thing that might be useful for the ${target.role} role: ${s}${link ? ` More of my work is here: ${link}` : ''}`);
    tries.push(`${hi}one more thing that might be useful: ${s}${link ? ` More of my work is here: ${link}` : ''}`);
    tries.push(`${hi}one more thing that might be useful: ${s}`);
  }
  if (link) tries.push(`${hi}here's the code behind the project I mentioned, in case it's useful: ${link}. Happy to walk through it in 10 minutes.`);
  const fit = tries.find((t) => countWords(t) < 50);
  return (fit || tries[tries.length - 1] || '').replace(/^one/, 'One').replace(/^here/, 'Here');
}

/** Everything at once, for a new target: the best proof point, then the subject, email and follow-up. */
export function composeAll(store, target) {
  const ranked = rankProofs(store.resume, target);
  const proof = store.resume.proofs.find((p) => p.id === target.proofId) || (ranked[0] && ranked[0].proof) || null;
  return {
    proofId: proof ? proof.id : '',
    subject: composeSubject(store, target, proof),
    body: composeEmail(store, target, proof),
    followup: composeFollowup(store, target, proof),
  };
}
