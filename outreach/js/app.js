import {
  STORE_KEY, STATUSES, ARRANGEMENTS, emptyStore, cleanStore, cleanTarget, newId, proofText, proofLine, readiness,
} from './store.js';
import { verify, BANNED, splitSignoff, emailsIn, linkedinsIn, resolveProof } from './rubric.js';
import { rankProofs, composeSubject, composeEmail, composeFollowup } from './draft.js';
import {
  todayKey, followupDue, dueItems, stats, setStatus, contactedRecently, daysBetween, dayMs, companyKey,
} from './log.js';
import { renderWorkspace, renderBundle, renderLog, parseBundle, workspaceFromFiles, AGENT_FILES } from './workspace.js';
import { renderTarget, renderTargets, parseAgentOutput } from './format.js';
import { sampleStore } from './sample.js';
import { urls } from './text.js';

const TAB_KEY = 'outreach:tab';
const TABS = ['targets', 'workspace', 'agent'];
const FILTERS = [
  { id: 'active', label: 'Active', has: ['drafted', 'sent', 'followed-up'] },
  { id: 'replied', label: 'Replied', has: ['replied', 'call'] },
  { id: 'closed', label: 'Closed', has: ['no-reply', 'closed'] },
  { id: 'all', label: 'All', has: STATUSES.map((s) => s.id) },
];
const STATUS_ORDER = ['drafted', 'sent', 'followed-up', 'replied', 'call', 'no-reply', 'closed'];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const LONG = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const SHORT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

let store = emptyStore();
let storageOk = true;
let tab = 'targets';
const ui = { filter: 'active', cur: null, imported: null, importText: '' };

// ---------------------------------------------------------------- storage

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    localStorage.setItem(`${STORE_KEY}:probe`, '1');
    localStorage.removeItem(`${STORE_KEY}:probe`);
    const t = localStorage.getItem(TAB_KEY);
    if (TABS.includes(t)) tab = t;
  } catch {
    storageOk = false;
  }
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { /* a damaged save starts fresh */ }
  store = cleanStore(data);
}

// Typing saves after a short pause; leaving the page saves anything still pending (and only that, so a tab
// that sat idle never overwrites what another tab saved).
let dirty = false;
function save() {
  clearTimeout(save.timer);
  dirty = false;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { storageOk = false; }
  $('#storage-warning').hidden = storageOk;
}
function saveSoon() {
  dirty = true;
  clearTimeout(save.timer);
  save.timer = setTimeout(save, 300);
}
const flush = () => { if (dirty) save(); };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

// ---------------------------------------------------------------- small helpers

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast(`Copied ${what}.`);
}

function download(name, text, type = 'text/markdown') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}

function dayLabel(key, today) {
  if (!key) return '';
  const d = daysBetween(today, key);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  if (d > 1 && d < 7) return WEEKDAY.format(dayMs(key));
  return SHORT.format(dayMs(key));
}

const statusOf = (id) => STATUSES.find((s) => s.id === id) || STATUSES[0];
const statusClass = (id) => ({ sent: 'accent', 'followed-up': 'accent', replied: 'good', call: 'good' })[id] || '';
const reportFor = (t, today) => verify(t, store, { today, targets: store.targets });
const scoreHtml = (r) => `<span class="score ${r.pass ? 'all' : ''}" title="${r.passed} of 6 verification checks pass">${r.passed}/6</span>`;
const firstTitle = () => String(store.profile.titles).split(/[,;]/)[0].trim();

function signature() {
  return [store.voice.signoff || 'Best,', store.profile.name, urls(store.profile.links)[0]].filter(Boolean).join('\n');
}

function emailText(t) {
  return { subject: t.subject, body: `${splitSignoff(t.body).body}\n\n${signature()}` };
}

// ---------------------------------------------------------------- the page

function render() {
  const today = todayKey();
  $('#sample-banner').hidden = !store.sample;
  $('#storage-warning').hidden = storageOk;
  const due = dueItems(store.targets, today).filter((i) => i.kind === 'followup').length;
  $('#count-due').hidden = !due;
  $('#count-due').textContent = due;
  for (const t of TABS) {
    $(`.tab[data-tab="${t}"]`).setAttribute('aria-selected', String(t === tab));
    $(`#view-${t}`).hidden = t !== tab;
  }
  if (tab === 'targets') renderTargetsView(today);
  if (tab === 'workspace') renderWorkspaceView();
  if (tab === 'agent') renderAgentView(today);
}

function setupCallout() {
  const { ready, missing } = readiness(store);
  if (ready) return '';
  return `<section class="panel callout" style="margin-bottom:20px">
    <div class="panel-head"><h3>Set up your workspace first</h3></div>
    <p class="small">Drafts and checks are built only from what you tell Outreach about yourself. Still missing: ${esc(missing.join(', '))}.</p>
    <div class="row"><button type="button" class="btn primary small" data-tab-go="workspace">Open Workspace</button>
    ${store.targets.length || store.resume.proofs.length ? '' : '<button type="button" class="btn small" data-act="sample">Try it with sample data</button>'}</div>
  </section>`;
}

function renderTargetsView(today) {
  const st = stats(store.targets, today);
  const due = dueItems(store.targets, today);
  const reports = new Map(store.targets.map((t) => [t.id, reportFor(t, today)]));
  const drafts = store.targets.filter((t) => t.status === 'drafted');
  const ready = drafts.filter((t) => reports.get(t.id).pass && !reports.get(t.id).warnings.length).length;
  const followups = due.filter((i) => i.kind === 'followup').length;
  const parts = [];
  if (followups) parts.push(`<b>${plural(followups, 'follow-up')}</b> due`);
  if (ready) parts.push(`<b>${plural(ready, 'draft')}</b> ready to send`);
  if (drafts.length - ready) parts.push(`${plural(drafts.length - ready, 'draft')} still failing a check`);
  if (st.sentThisWeek) parts.push(`${st.sentThisWeek} sent this week`);
  const summary = store.targets.length
    ? `${parts.join(', ') || 'Nothing due.'}${parts.length ? '.' : ''}`
    : 'Add a company you’d like to work at, or let the agent find recruiters near you. Every draft is checked against the six-point rubric before you send it.';

  const filter = FILTERS.find((f) => f.id === ui.filter) || FILTERS[0];
  const rows = store.targets.filter((t) => filter.has.includes(t.status)).sort((a, b) => {
    const da = followupDue(a) && followupDue(a) <= today ? 0 : 1;
    const db = followupDue(b) && followupDue(b) <= today ? 0 : 1;
    return da - db || STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || b.updated.localeCompare(a.updated);
  });

  const row = (t) => {
    const r = reports.get(t.id);
    const fd = followupDue(t);
    const meta = [];
    if (t.status === 'drafted') meta.push(t.date ? `Drafted ${dayLabel(t.date, today)}` : 'Draft');
    if (t.sentOn) meta.push(`Sent ${dayLabel(t.sentOn, today)}`);
    if (fd) meta.push(fd <= today ? `<span class="${fd < today ? 'hot' : 'warm'}">Follow up ${fd < today ? `(due ${dayLabel(fd, today)})` : 'today'}</span>` : `Follow up ${dayLabel(fd, today)}`);
    if (t.followedOn) meta.push(`Followed up ${dayLabel(t.followedOn, today)}`);
    if (t.status === 'drafted' && r.warnings.length) meta.push('<span class="warm">Emailed this company in the last 30 days</span>');
    return `<button type="button" class="trow" data-open="${esc(t.id)}">
      <span><strong>${esc(t.company)}</strong><span class="sub">${esc([t.name || 'No contact yet', t.title, t.location].filter(Boolean).join(' · '))}</span></span>
      <span class="tags">${scoreHtml(r)}<span class="pill ${statusClass(t.status)}">${esc(statusOf(t.status).label)}</span></span>
      ${meta.length ? `<span class="meta">${meta.join('<span aria-hidden="true">·</span>')}</span>` : ''}
    </button>`;
  };

  const dueHtml = due.length ? `<div class="due-list">${due.map((i) => `<div class="due-item">
      <div><strong>${i.kind === 'followup' ? `Follow up with ${esc(i.target.name || i.target.company)}` : `No reply from ${esc(i.target.name || i.target.company)}`}</strong>
      <span class="small muted">${esc(i.target.company)} · ${i.kind === 'followup' ? (i.late > 0 ? `<span class="hot">${plural(i.late, 'day')} late</span>` : 'due today') : `followed up ${dayLabel(i.target.followedOn, today)}`}</span></div>
      ${i.kind === 'followup' ? `<button type="button" class="btn small" data-open="${esc(i.target.id)}">Open</button>`
    : `<button type="button" class="btn small" data-act="mark-quiet" data-id="${esc(i.target.id)}">No response</button>`}
    </div>`).join('')}</div>` : '<p class="empty">Nothing due. Follow-ups come up 4 days after you send (Mondays, if that lands on a weekend).</p>';

  const recent = contactedRecently(store.targets, today);
  $('#view-targets').innerHTML = `
    <div class="hero">
      <p class="hero-date">${esc(LONG.format(new Date()))}</p>
      <h2>Outreach</h2>
      <p class="summary">${summary}</p>
    </div>
    ${setupCallout()}
    <dl class="tiles">
      <div class="tile"><dt>Drafts</dt><dd>${st.drafted}</dd></div>
      <div class="tile"><dt>Sent</dt><dd>${st.sent}</dd></div>
      <div class="tile"><dt>Follow-ups due</dt><dd>${st.due}</dd></div>
      <div class="tile"><dt>Reply rate</dt><dd>${st.replyRate == null ? '–' : `${Math.round(st.replyRate * 100)}%`}</dd></div>
    </dl>
    <div class="grid">
      <section class="panel">
        <div class="panel-head">
          <h3>Targets</h3>
          <div class="row">
            <div class="chips" role="group" aria-label="Show">${FILTERS.map((f) => `<button type="button" class="chip" data-filter="${f.id}" aria-pressed="${f.id === filter.id}">${f.label}</button>`).join('')}</div>
            <button type="button" class="btn primary small" data-act="new">+ New target</button>
          </div>
        </div>
        ${rows.length ? `<div class="trows">${rows.map(row).join('')}</div>`
    : `<p class="empty">${store.targets.length ? 'Nothing here.' : 'No targets yet. Add one, or paste an agent’s drafts under <a href="#" data-tab-go="agent">Agent</a>.'}</p>`}
      </section>
      <aside class="stack">
        <section class="panel"><div class="panel-head"><h3>Due</h3></div>${dueHtml}</section>
        <section class="panel">
          <div class="panel-head"><h3>Emailed in the last 30 days</h3></div>
          ${recent.length ? `<div class="due-list">${recent.map((t) => `<div class="due-item"><div><strong>${esc(t.company)}</strong><span class="small muted">${esc(t.name || '')}</span></div><span class="small muted">${esc(dayLabel(t.sentOn, today))}</span></div>`).join('')}</div>
          <p class="small muted" style="margin:10px 0 0">The agent skips these, so no company hears from you twice in a month.</p>`
    : '<p class="empty">No one yet. Companies you email show up here for 30 days, and the agent skips them.</p>'}
        </section>
      </aside>
    </div>`;
}

// ---------------------------------------------------------------- the target editor

function field(name, label, value, { type = 'text', hint = '', placeholder = '', rows = 0, required = false } = {}) {
  const input = rows
    ? `<textarea name="${name}" id="f-${name}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
    : `<input type="${type}" name="${name}" id="f-${name}" value="${esc(value)}" placeholder="${esc(placeholder)}"${required ? ' required' : ''} autocomplete="off" spellcheck="${type === 'text'}">`;
  return `<label class="field" for="f-${name}"><span>${label}${hint ? ` <em>${hint}</em>` : ''}</span>${input}</label>`;
}

function openEditor(id) {
  const t = store.targets.find((x) => x.id === id);
  if (!t) return;
  ui.cur = t;
  renderEditor();
  const dlg = $('#editor');
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

function newTarget() {
  ui.cur = cleanTarget({ company: '-', status: 'drafted', date: todayKey() });
  ui.cur.company = '';
  ui.cur.isNew = true;
  renderEditor();
  $('#editor').showModal();
  $('#f-company').focus();
}

/** Puts the target being edited into the store (once it has a company) and saves. */
function commit() {
  const t = ui.cur;
  if (!t) return;
  t.updated = new Date().toISOString();
  if (!t.company.trim()) return;
  if (t.isNew) {
    delete t.isNew;
    store.targets.push(t);
  }
  saveSoon();
}

function proofOptions(t) {
  const ranked = rankProofs(store.resume, t);
  const resolved = resolveProof(t, store.resume);
  const opts = ranked.map(({ proof, matches }, i) => `<option value="${esc(proof.id)}"${resolved && resolved.id === proof.id ? ' selected' : ''}>
    ${esc(proof.label || proof.action.slice(0, 50))}${i === 0 && matches.length ? ' (best match)' : ''}${matches.length ? `: matches ${esc(matches.slice(0, 3).join(', '))}` : ''}</option>`);
  return `<option value=""${resolved ? '' : ' selected'}>${store.resume.proofs.length ? 'Best match automatically' : 'No proof points yet (add them in Workspace)'}</option>${opts.join('')}`;
}

function renderEditor() {
  const t = ui.cur;
  const statusOpts = STATUSES.map((s) => `<option value="${s.id}"${s.id === t.status ? ' selected' : ''}>${s.label}</option>`).join('');
  $('#editor-body').innerHTML = `
    <form method="dialog" class="dialog-close"><button class="icon-btn" aria-label="Close">${CLOSE_ICON}</button></form>
    <h2 id="editor-title">${esc(t.company || 'New target')}</h2>
    <p class="small muted" id="ed-sub"></p>
    <div class="editor-grid">
      <div class="editor-main">
        <h3>1 · Who, and why now</h3>
        <div class="two">
          ${field('company', 'Company', t.company, { required: true, placeholder: 'Bluebonnet Pay' })}
          ${field('location', 'Office location', t.location, { placeholder: 'Frisco, TX' })}
          ${field('name', 'Contact name', t.name, { placeholder: 'A specific recruiter or hiring manager' })}
          ${field('title', 'Their title', t.title, { placeholder: 'Technical Recruiter' })}
        </div>
        ${field('contact', 'Work email or LinkedIn profile', t.contact, { placeholder: 'jordan@company.com or linkedin.com/in/…' })}
        <div class="two">
          ${field('role', 'Target job', t.role, { placeholder: firstTitle() || 'Software Engineer Intern' })}
          ${field('source', 'Source link', t.source, { type: 'url', hint: 'posting, news or profile', placeholder: 'https://…' })}
        </div>
        ${field('trigger', 'Why now', t.trigger, { rows: 2, hint: 'the posting, news or team', placeholder: 'Software Engineer Intern posting opened this week; new Frisco office' })}
        ${field('need', 'What they’re building or need', t.need, { rows: 2, placeholder: 'real-time payments infrastructure' })}
        <label class="check-label"><input type="checkbox" name="verified"${t.verified ? ' checked' : ''}> I checked they work there now</label>
        <div id="ed-dedupe" style="margin-top:12px"></div>

        <h3>2 · Proof point</h3>
        <label class="field" for="f-proofId"><span>From your proof bank <em>ranked by how well it answers their need</em></span>
          <select name="proofId" id="f-proofId">${proofOptions(t)}</select></label>
        <p class="small muted" id="ed-proof" style="margin-top:-6px"></p>

        <h3>3 · Email</h3>
        ${field('subject', 'Subject', t.subject, { hint: '3–6 words', placeholder: 'SWE intern (Richardson) — payments' })}
        <label class="field" for="f-body"><span>Body <em>greeting to question; your sign-off is added for you</em></span>
          <textarea name="body" id="f-body" rows="12" placeholder="Hi Jordan,&#10;&#10;Hook: the role or news, and that you're local.&#10;&#10;Proof: one result from your proof bank, tied to their need.&#10;&#10;One easy question?">${esc(t.body)}</textarea>
          <span class="field-foot"><span><span class="wc" id="wc-body"></span> words · aim for 75–125</span>
          <button type="button" class="btn small" data-act="draft">${t.body ? 'Rewrite first draft' : 'Write a first draft'}</button></span></label>

        <h3>4 · Day 4 follow-up</h3>
        <label class="field" for="f-followup"><span>Follow-up <em>under 50 words, with something new</em></span>
          <textarea name="followup" id="f-followup" rows="4" placeholder="A link to a project, or a second result. Never “bumping this”.">${esc(t.followup)}</textarea>
          <span class="field-foot"><span><span class="wc" id="wc-followup"></span> words · under 50</span>
          <button type="button" class="btn small" data-act="draft-followup">Write a follow-up</button></span></label>
        ${field('notes', 'Notes', t.notes, { rows: 2, placeholder: 'Their reply, call time, who they referred you to…' })}
      </div>

      <aside class="editor-side">
        <section class="panel">
          <div class="panel-head"><h3>Verification</h3><span id="ed-score"></span></div>
          <ul class="checks" id="ed-checks"></ul>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Status</h3></div>
          <label class="field" for="f-status"><span>Where it stands</span><select name="status" id="f-status">${statusOpts}</select></label>
          <div class="two">
            ${field('sentOn', 'Sent', t.sentOn, { type: 'date' })}
            ${field('followedOn', 'Followed up', t.followedOn, { type: 'date' })}
          </div>
          <p class="small muted" id="ed-due" style="margin:0 0 10px"></p>
          <div class="row" id="ed-status-acts"></div>
        </section>
      </aside>
    </div>
    <div class="dlg-foot">
      <a class="btn primary" id="ed-mail" target="_blank" rel="noopener">Open in Mail</a>
      <button type="button" class="btn" data-act="copy-email">Copy email</button>
      <button type="button" class="btn" data-act="copy-followup">Copy follow-up</button>
      <button type="button" class="btn ghost" data-act="copy-md">Copy as Markdown</button>
      <span class="spacer"></span>
      <button type="button" class="btn ghost danger" data-act="delete">Delete</button>
    </div>`;
  refreshEditor();
}

/** Updates everything derived from the fields (scorecard, counts, links) without touching the fields themselves. */
function refreshEditor() {
  const t = ui.cur;
  if (!t) return;
  const today = todayKey();
  const r = reportFor(t, today);
  $('#editor-title').textContent = t.company || 'New target';
  $('#ed-sub').textContent = [t.name, t.title, t.location].filter(Boolean).join(' · ') || 'Fill in who you’re writing to. The checks update as you type.';
  $('#ed-score').innerHTML = scoreHtml(r);
  $('#ed-checks').innerHTML = r.checks.map((c) => `<li class="${c.pass ? 'pass' : 'fail'}">
    <span class="mark" aria-hidden="true">${c.pass ? '✓' : '✗'}</span>
    <span class="name">${esc(c.label)} <span class="visually-hidden">${c.pass ? 'passes' : 'fails'}</span>${c.id === 'voice' ? ` <span class="muted small">(${r.words} words)</span>` : ''}</span>
    ${c.notes.length ? `<ul>${c.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</li>`).join('');
  $('#ed-dedupe').innerHTML = r.warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('');
  const wcb = $('#wc-body');
  wcb.textContent = r.words;
  wcb.className = `wc ${r.words >= 75 && r.words <= 125 ? 'ok' : r.words ? 'hot' : ''}`;
  const wcf = $('#wc-followup');
  wcf.textContent = r.followupWords;
  wcf.className = `wc ${r.followupWords && r.followupWords < 50 ? 'ok' : r.followupWords ? 'hot' : ''}`;
  const proof = r.proof || rankProofs(store.resume, t)[0]?.proof;
  $('#ed-proof').textContent = proof ? `${r.proof ? '' : 'Best match: '}${proofLine(proof).replace(/\*\*/g, '')}` : '';

  const mail = $('#ed-mail');
  const email = emailsIn(t.contact)[0];
  const profile = linkedinsIn(t.contact)[0];
  if (email) {
    const { subject, body } = emailText(t);
    mail.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    mail.textContent = 'Open in Mail';
    mail.removeAttribute('aria-disabled');
  } else if (profile) {
    mail.href = /^https?:/i.test(profile) ? profile : `https://${profile}`;
    mail.textContent = 'Open LinkedIn';
    mail.removeAttribute('aria-disabled');
  } else {
    mail.removeAttribute('href');
    mail.textContent = 'Open in Mail';
    mail.setAttribute('aria-disabled', 'true');
  }

  const fd = followupDue(t);
  $('#ed-due').innerHTML = fd ? `Day 4 follow-up due <b>${esc(dayLabel(fd, today))}</b>.` : t.status === 'drafted' ? 'Send it from your own mail, then mark it sent. The follow-up comes due 4 days later.' : '';
  $('#ed-status-acts').innerHTML = t.status === 'drafted'
    ? '<button type="button" class="btn small primary" data-act="mark-sent">Mark sent today</button>'
    : t.status === 'sent' ? '<button type="button" class="btn small primary" data-act="mark-followed">Mark follow-up sent today</button>'
      : '';
}

function applyStatus(status) {
  const t = ui.cur;
  Object.assign(t, setStatus(t, status, todayKey()));
  commit();
  renderEditor();
}

const editorBody = $('#editor-body');
editorBody.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.name || !ui.cur || el.name === 'status') return;
  ui.cur[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  commit();
  refreshEditor();
});
editorBody.addEventListener('change', (e) => {
  const el = e.target;
  if (!ui.cur) return;
  if (el.name === 'status') applyStatus(el.value);
  if (['role', 'need', 'trigger'].includes(el.name)) $('#f-proofId').innerHTML = proofOptions(ui.cur);
  if (el.name === 'sentOn' || el.name === 'followedOn') refreshEditor();
});
$('#editor').addEventListener('close', () => {
  flush();
  ui.cur = null;
  render();
});

function draftEmail() {
  const t = ui.cur;
  if (!t.company.trim()) { toast('Add the company first.'); $('#f-company').focus(); return; }
  if (t.body.trim() && !confirm('Replace the email you have with a fresh first draft?')) return;
  const proof = store.resume.proofs.find((p) => p.id === t.proofId) || rankProofs(store.resume, t)[0]?.proof || null;
  if (!proof) toast('Add proof points in Workspace: the draft is built from them.');
  t.proofId = proof ? proof.id : '';
  t.subject = composeSubject(store, t, proof);
  t.body = composeEmail(store, t, proof);
  if (!t.followup.trim()) t.followup = composeFollowup(store, t, proof);
  commit();
  renderEditor();
  toast('Drafted. Now make it sound like you.');
}

function draftFollowup() {
  const t = ui.cur;
  if (t.followup.trim() && !confirm('Replace the follow-up you have?')) return;
  const proof = store.resume.proofs.find((p) => p.id === t.proofId) || rankProofs(store.resume, t)[0]?.proof || null;
  t.followup = composeFollowup(store, t, proof);
  if (!t.followup) toast('Add a second proof point or a portfolio link: the follow-up needs something new to say.');
  commit();
  renderEditor();
}

// ---------------------------------------------------------------- workspace

function bind(path, label, { hint = '', placeholder = '', rows = 0 } = {}) {
  const [sect, key] = path.split('.');
  const value = store[sect][key];
  const id = `w-${sect}-${key}`;
  const input = rows
    ? `<textarea id="${id}" data-bind="${path}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
    : `<input type="text" id="${id}" data-bind="${path}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off">`;
  return `<label class="field" for="${id}"><span>${label}${hint ? ` <em>${hint}</em>` : ''}</span>${input}</label>`;
}

function proofCard(p, i) {
  const f = (key, label, placeholder, hint = '') => `<label class="field" for="p-${esc(p.id)}-${key}"><span>${label}${hint ? ` <em>${hint}</em>` : ''}</span>
    <input type="text" id="p-${esc(p.id)}-${key}" data-proof="${esc(p.id)}" data-field="${key}" value="${esc(p[key])}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`;
  return `<div class="proof-card" data-card="${esc(p.id)}">
    <div class="panel-head"><strong>Proof point ${i + 1}</strong><button type="button" class="btn ghost small danger" data-act="remove-proof" data-id="${esc(p.id)}">Remove</button></div>
    <div class="two">${f('label', 'Short name', 'Fraud alert pipeline')}${f('tools', 'Tools or skills', 'Python and Kafka')}</div>
    ${f('action', 'What you did', 'Built a real-time fraud alert pipeline for a student fintech lab', 'start with a verb')}
    ${f('result', 'The result, with its number', 'a 32% drop in false positives')}
    <p class="preview">${esc(proofText(p) || 'Fill these in. Emails may only use numbers and tools that appear here or in your history.')}</p>
  </div>`;
}

function readinessHtml() {
  const { ready, missing } = readiness(store);
  return ready
    ? '<p class="small ok" style="margin:0 0 18px">Ready. The drafter and the agent have what they need.</p>'
    : `<p class="warn">Still missing: ${esc(missing.join(', '))}.</p>`;
}

function renderWorkspaceView() {
  const r = store.resume;
  const arr = ARRANGEMENTS.map((a) => `<label class="check-label"><input type="checkbox" data-arr="${a.id}"${store.profile.arrangement.includes(a.id) ? ' checked' : ''}> ${a.label}</label>`).join('');
  $('#view-workspace').innerHTML = `
    <div class="hero">
      <p class="hero-date">Workspace</p>
      <h2>What you bring</h2>
      <p class="summary">The blueprint’s four files, as forms. Drafts, the agent and the checks use only what’s here, so every number in an email traces back to your own record.</p>
    </div>
    <div id="ws-ready">${readinessHtml()}</div>
    <div class="grid">
      <div class="stack">
        <section class="panel">
          <div class="panel-head"><h3>Proof bank and resume</h3><button type="button" class="btn ghost small" data-act="copy-file" data-file="resume_master.md">Copy resume_master.md</button></div>
          ${bind('resume.valueProp', 'Core value proposition', { hint: '1–2 sentences', rows: 2, placeholder: 'What you do best and the impact it has.' })}
          <p class="small muted">Each proof point is one result: <b>what you did</b>, <b>the result with its number</b>, and <b>the tools</b>. Emails quote these exactly.</p>
          <div id="proofs">${r.proofs.map(proofCard).join('')}</div>
          <button type="button" class="btn small" data-act="add-proof" style="margin-bottom:18px">+ Add a proof point</button>
          ${bind('resume.skills', 'Technical and domain skills', { hint: 'one group per line', rows: 3, placeholder: 'Languages: Python, Java, SQL\nCloud: AWS, Docker' })}
          ${bind('resume.history', 'Work history', { hint: 'paste your full resume', rows: 10, placeholder: 'Roles, schools, dates and bullets. Anything an email claims about you must be here.' })}
        </section>
      </div>
      <aside class="stack">
        <section class="panel">
          <div class="panel-head"><h3>Profile and targeting</h3><button type="button" class="btn ghost small" data-act="copy-file" data-file="user_profile.md">Copy .md</button></div>
          ${bind('profile.name', 'Full name')}
          ${bind('profile.location', 'Current location', { placeholder: 'Richardson, TX 75080' })}
          ${bind('profile.area', 'Cities that count as local', { hint: 'the geo check uses these', rows: 2, placeholder: 'Dallas, Plano, Frisco, Irving, Addison' })}
          ${bind('profile.radius', 'Target radius', { placeholder: 'Within 25 miles of Richardson, TX' })}
          <div class="field"><span>Work arrangement</span><div class="arrangement">${arr}</div></div>
          ${bind('profile.titles', 'Target job titles', { placeholder: 'Software Engineer Intern, Data Analyst Intern' })}
          ${bind('profile.industries', 'Target industries', { placeholder: 'FinTech, Healthcare Tech' })}
          ${bind('profile.size', 'Company size', { placeholder: 'Series B+ startups, Fortune 500' })}
          ${bind('profile.links', 'Portfolio, LinkedIn, GitHub', { hint: 'the first link goes under your name', placeholder: 'https://github.com/you' })}
          ${bind('profile.availability', 'Availability for calls', { placeholder: 'Tue–Thu 10am–3pm CT' })}
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Voice and style</h3><button type="button" class="btn ghost small" data-act="copy-file" data-file="voice_and_style.md">Copy .md</button></div>
          ${bind('voice.tone', 'Tone', { placeholder: 'Direct, warm, peer-to-peer' })}
          ${bind('voice.structure', 'Sentence structure')}
          ${bind('voice.signoff', 'Sign-off', { placeholder: 'Best,' })}
          ${bind('voice.samples', 'Your own writing', { hint: '1–2 real emails or messages', rows: 6, placeholder: 'Paste something you actually wrote so drafts can sound like you.' })}
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Import .md files</h3></div>
          <p class="small muted">Already filled in the blueprint’s files, or have an exported bundle? Paste one here.</p>
          <label class="field" for="ws-import"><span class="visually-hidden">Markdown to import</span><textarea id="ws-import" rows="4" placeholder="# User Profile &amp; Targeting Criteria…"></textarea></label>
          <button type="button" class="btn small" data-act="import-md">Import</button>
        </section>
      </aside>
    </div>`;
}

const wsView = $('#view-workspace');
wsView.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.bind) {
    const [sect, key] = el.dataset.bind.split('.');
    store[sect][key] = el.value;
  } else if (el.dataset.arr) {
    const set = new Set(store.profile.arrangement);
    if (el.checked) set.add(el.dataset.arr); else set.delete(el.dataset.arr);
    store.profile.arrangement = ARRANGEMENTS.map((a) => a.id).filter((id) => set.has(id));
  } else if (el.dataset.proof) {
    const p = store.resume.proofs.find((x) => x.id === el.dataset.proof);
    if (!p) return;
    p[el.dataset.field] = el.value;
    const card = el.closest('.proof-card');
    $('.preview', card).textContent = proofText(p) || 'Fill these in.';
  } else return;
  saveSoon();
  $('#ws-ready').innerHTML = readinessHtml();
});

function importMarkdown(text) {
  const files = parseBundle(text);
  const names = Object.keys(files).filter((f) => /^(user_profile|resume_master|voice_and_style|outreach_log)\.md$/.test(f));
  if (!names.length) { toast('That doesn’t look like one of the workspace files.'); return; }
  const parsed = workspaceFromFiles(files);
  const replacing = names.filter((n) => n !== 'outreach_log.md');
  if (replacing.length && !confirm(`Replace your ${replacing.join(', ')} with the pasted version?`)) return;
  if (files['user_profile.md']) store.profile = parsed.profile;
  if (files['resume_master.md']) store.resume = parsed.resume;
  if (files['voice_and_style.md']) store.voice = parsed.voice;
  let added = 0;
  if (files['outreach_log.md']) {
    for (const t of parsed.targets) {
      const dup = store.targets.some((x) => companyKey(x.company) === companyKey(t.company) && x.name.toLowerCase() === t.name.toLowerCase());
      if (!dup) { store.targets.push(t); added++; }
    }
  }
  save();
  render();
  toast(`Imported ${names.join(', ')}${files['outreach_log.md'] ? ` (${plural(added, 'new log row')})` : ''}.`);
}

// ---------------------------------------------------------------- agent

async function bundleText() {
  const agent = {};
  await Promise.all(AGENT_FILES.map(async (f) => {
    try {
      const res = await fetch(`agent/${f}`, { cache: 'no-cache' });
      if (res.ok) agent[f] = await res.text();
    } catch { /* offline: the bundle still carries the workspace files */ }
  }));
  return renderBundle(store, agent, { today: todayKey(), site: `${location.origin}${location.pathname}` });
}

function renderAgentView(today) {
  const role = firstTitle() || '[role]';
  $('#view-agent').innerHTML = `
    <div class="hero">
      <p class="hero-date">Agent</p>
      <h2>Let an agent find the people</h2>
      <p class="summary">An agent with web search does the discovery and the first drafts. This page checks its work against the same six points and tracks what you send. Nothing is ever sent for you.</p>
    </div>
    <div class="grid">
      <div class="stack">
        <section class="panel">
          <div class="panel-head"><h3>1. Export your workspace</h3></div>
          <p class="small">One Markdown file: the agent’s instructions (system prompt, workflow, rubric) and your four workspace files.</p>
          ${readinessHtml()}
          <div class="row"><button type="button" class="btn primary" data-act="download-bundle">Download outreach-workspace.md</button>
          <button type="button" class="btn" data-act="copy-bundle">Copy it</button></div>
          <p class="small muted" style="margin:12px 0 0">It holds your resume and your outreach log. Give it only to an agent you trust, and don’t commit it: this site’s repository is public (<code>outreach/workspace/</code> is ignored by git for exactly this).</p>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>2. Run the agent</h3></div>
          <p class="small" style="margin-bottom:4px"><b>Claude Code.</b> Start a session on this site’s repository, attach the file, and send:</p>
          <pre class="cmd" id="agent-cmd">/recruiter-outreach Find 5 recruiters near me for ${esc(role)}</pre>
          <div class="row" style="margin-bottom:14px"><button type="button" class="btn small" data-act="copy-cmd">Copy command</button></div>
          <p class="small muted">The skill searches for local companies and named recruiters, drafts in your voice, then runs this page’s checker (<code>node scripts/outreach.mjs check</code>) and rewrites until every draft passes all six. It drops anyone it can’t verify, and it never sends.</p>
          <p class="small" style="margin:14px 0 0"><b>Astra 6.2, or another agent with web search.</b> Paste or upload the file as the master agent specification, then ask: <i>“Find 5 recruiters near me for ${esc(role)} and draft outreach.”</i></p>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>3. Check the agent’s output</h3></div>
          <p class="small">Paste its answer in the Standard Output Format. Every draft runs through the six checks here, whatever its own scorecard claims.</p>
          <label class="field" for="agent-output"><span class="visually-hidden">Agent output</span>
            <textarea id="agent-output" rows="8" placeholder="### Target #1: Company — Name (Title)&#10;- **Location:** …">${esc(ui.importText)}</textarea></label>
          <div class="row"><button type="button" class="btn primary small" data-act="check-output">Check drafts</button></div>
          <div id="import-result" class="import-result">${importResultHtml(today)}</div>
        </section>
      </div>
      <aside class="stack">
        <section class="panel">
          <div class="panel-head"><h3>The five phases</h3></div>
          <ol class="steps small">
            <li><b>Local company discovery.</b> Companies in your cities hiring for your roles, minus anyone emailed in 30 days. <span class="muted">Agent</span></li>
            <li><b>Recruiter identification.</b> A named recruiter or hiring manager, a current title, a source link. <span class="muted">Agent</span></li>
            <li><b>Relevance mapping.</b> Their need, matched to one of your proof points, plus a local anchor. <span class="muted">Agent or the drafter here</span></li>
            <li><b>Cold email.</b> Subject, hook, proof, one low-friction question. 75–125 words. <span class="muted">Agent or the drafter, then you</span></li>
            <li><b>Day 4 follow-up.</b> Under 50 words, with a link or a second result. <span class="muted">Agent or the drafter</span></li>
          </ol>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>The six checks</h3></div>
          <ol class="steps small">
            <li><b>Factual grounding.</b> Every number, tool and employer appears in your resume.</li>
            <li><b>Recruiter and geo accuracy.</b> A named person with a real title, a personal address or profile, a source, in a local city.</li>
            <li><b>Voice.</b> First person, short sentences, none of ${BANNED.length} banned phrases, your sign-off.</li>
            <li><b>Brevity.</b> 75–125 words, short paragraphs, a 3–6 word subject, a follow-up under 50.</li>
            <li><b>Relevance bridge.</b> Names the company, points at the role or news, uses your proof point.</li>
            <li><b>Low-friction CTA.</b> Ends on one short question; no interview demands.</li>
          </ol>
          <p class="small muted" style="margin:6px 0 0">The full rules: <a href="agent/verification_rubric.md">verification_rubric.md</a>. The agent’s instructions: <a href="agent/system_prompt.md">system_prompt.md</a>, <a href="agent/workflow.md">workflow.md</a>.</p>
        </section>
      </aside>
    </div>`;
}

function importResultHtml(today) {
  if (!ui.imported) return '';
  if (!ui.imported.length) return '<p class="warn">No targets found. The agent’s answer should use headings like “### Target #1: Company — Name (Title)”.</p>';
  const cards = ui.imported.map((t, i) => {
    const r = verify(t, store, { today, targets: store.targets });
    const fails = r.checks.filter((c) => !c.pass);
    const lied = t.agentFails && t.agentScore && !t.agentFails.length && !r.pass;
    return `<div class="import-card">
      <header><div><strong>${esc(t.company)} — ${esc(t.name || '?')}</strong><div class="small muted">${esc([t.title, t.location].filter(Boolean).join(' · '))}</div></div>
      <div class="row">${scoreHtml(r)}${t.agentScore ? `<span class="pill ${lied ? 'bad' : ''}">its scorecard: ${esc(t.agentScore)}</span>` : ''}</div></header>
      ${fails.length ? `<ul class="checks">${fails.map((c) => `<li class="fail"><span class="mark">✗</span><span class="name">${esc(c.label)}</span><ul>${c.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></li>`).join('')}</ul>` : '<p class="small ok" style="margin:0">Passes all six checks.</p>'}
      ${r.warnings.map((w) => `<p class="warn" style="margin:10px 0 0">${esc(w)}</p>`).join('')}
      <label class="check-label" style="margin-top:10px"><input type="checkbox" data-pick="${i}"${t.pick ? ' checked' : ''}> Add to my targets</label>
    </div>`;
  });
  const n = ui.imported.filter((t) => t.pick).length;
  return `${cards.join('')}<div class="row"><button type="button" class="btn primary" data-act="add-imported"${n ? '' : ' disabled'}>Add ${plural(n, 'target')}</button>
    <span class="small muted">Failing drafts come in too, so you can fix them in the editor.</span></div>`;
}

$('#view-agent').addEventListener('input', (e) => {
  if (e.target.id === 'agent-output') ui.importText = e.target.value;
});
$('#view-agent').addEventListener('change', (e) => {
  const i = e.target.dataset.pick;
  if (i == null || !ui.imported) return;
  ui.imported[+i].pick = e.target.checked;
  $('#import-result').innerHTML = importResultHtml(todayKey());
});

function checkOutput() {
  const today = todayKey();
  ui.imported = parseAgentOutput(ui.importText, store).map((t) => {
    const r = verify(t, store, { today, targets: store.targets });
    return { ...t, pick: r.warnings.length === 0 };
  });
  $('#import-result').innerHTML = importResultHtml(today);
}

function addImported() {
  const today = todayKey();
  let added = 0;
  let skipped = 0;
  for (const t of ui.imported.filter((x) => x.pick)) {
    const dup = store.targets.some((x) => companyKey(x.company) === companyKey(t.company) && x.name.toLowerCase() === t.name.toLowerCase() && x.status === 'drafted');
    if (dup) { skipped++; continue; }
    const proof = resolveProof(t, store.resume);
    const clean = cleanTarget({ ...t, id: newId(), proofId: proof ? proof.id : '', status: 'drafted', date: today });
    if (clean) { store.targets.push(clean); added++; }
  }
  save();
  ui.imported = null;
  ui.importText = '';
  tab = 'targets';
  ui.filter = 'active';
  render();
  toast(`Added ${plural(added, 'target')}${skipped ? ` (${skipped} already there)` : ''}.`);
}

// ---------------------------------------------------------------- one click handler for the page

function hasData() {
  return store.targets.length > 0 || store.resume.proofs.length > 0 || Boolean(store.profile.name);
}

function setTab(t) {
  tab = t;
  try { localStorage.setItem(TAB_KEY, t); } catch { /* fine */ }
  render();
  scrollTo({ top: 0 });
}

const ACTIONS = {
  sample() {
    if (hasData() && !store.sample && !confirm('Replace everything here with sample data? Export first if you want to keep it.')) return;
    store = sampleStore(todayKey());
    save();
    render();
    toast('Sample data loaded: a made-up student and companies.');
  },
  'clear-sample'() {
    store = emptyStore();
    save();
    render();
  },
  'export-json'() {
    download(`outreach-${todayKey()}.json`, JSON.stringify(store, null, 2), 'application/json');
  },
  'import-json'() {
    $('#import-input').click();
  },
  'download-log'() {
    download('outreach_log.md', renderLog(store.targets));
  },
  'copy-all'() {
    const withDrafts = store.targets.filter((t) => t.body);
    if (!withDrafts.length) { toast('No drafts yet.'); return; }
    copy(renderTargets(withDrafts, store, { today: todayKey(), targets: store.targets }), plural(withDrafts.length, 'draft'));
  },
  erase() {
    if (!confirm('Erase your workspace, drafts and log from this browser? This can’t be undone.')) return;
    store = emptyStore();
    save();
    render();
  },
  new: newTarget,
  draft: draftEmail,
  'draft-followup': draftFollowup,
  'copy-email'() {
    const { subject, body } = emailText(ui.cur);
    copy(`Subject: ${subject}\n\n${body}`, 'the email');
  },
  'copy-followup'() {
    copy(ui.cur.followup, 'the follow-up');
  },
  'copy-md'() {
    const i = Math.max(0, store.targets.indexOf(ui.cur));
    copy(renderTarget(i + 1, ui.cur, store, reportFor(ui.cur, todayKey())), 'it in the Standard Output Format');
  },
  'mark-sent'() {
    const r = reportFor(ui.cur, todayKey());
    if (!r.pass && !confirm(`${plural(6 - r.passed, 'check')} still ${6 - r.passed === 1 ? 'fails' : 'fail'}. Mark it sent anyway?`)) return;
    applyStatus('sent');
    toast('Marked sent. The follow-up comes due in 4 days.');
  },
  'mark-followed'() {
    applyStatus('followed-up');
  },
  'mark-quiet'(el) {
    const t = store.targets.find((x) => x.id === el.dataset.id);
    if (!t) return;
    Object.assign(t, setStatus(t, 'no-reply', todayKey()));
    save();
    render();
  },
  delete() {
    const t = ui.cur;
    if (!confirm(`Delete ${t.company || 'this target'}?`)) return;
    store.targets = store.targets.filter((x) => x !== t);
    ui.cur = null;
    save();
    $('#editor').close();
  },
  'add-proof'() {
    store.resume.proofs.push({ id: newId(), label: '', action: '', result: '', tools: '' });
    save();
    renderWorkspaceView();
    const cards = $$('.proof-card');
    $('input', cards[cards.length - 1])?.focus();
  },
  'remove-proof'(el) {
    const p = store.resume.proofs.find((x) => x.id === el.dataset.id);
    if (!p) return;
    if (proofText(p) && !confirm(`Remove “${p.label || p.action}”?`)) return;
    store.resume.proofs = store.resume.proofs.filter((x) => x !== p);
    save();
    renderWorkspaceView();
  },
  'copy-file'(el) {
    copy(renderWorkspace(store)[el.dataset.file], el.dataset.file);
  },
  'import-md'() {
    importMarkdown($('#ws-import').value);
  },
  async 'download-bundle'() {
    download('outreach-workspace.md', await bundleText());
  },
  async 'copy-bundle'() {
    copy(await bundleText(), 'the workspace bundle');
  },
  'copy-cmd'() {
    copy($('#agent-cmd').textContent, 'the command');
  },
  'check-output': checkOutput,
  'add-imported': addImported,
};

document.addEventListener('click', (e) => {
  const tabBtn = e.target.closest('.tab[data-tab]');
  if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
  const go = e.target.closest('[data-tab-go]');
  if (go) { e.preventDefault(); setTab(go.dataset.tabGo); return; }
  const open = e.target.closest('[data-open]');
  if (open) { openEditor(open.dataset.open); return; }
  const chip = e.target.closest('[data-filter]');
  if (chip) { ui.filter = chip.dataset.filter; render(); return; }
  const act = e.target.closest('[data-act]');
  if (act && ACTIONS[act.dataset.act]) {
    const menu = act.closest('details.menu');
    if (menu) menu.open = false;
    ACTIONS[act.dataset.act](act);
  }
});

// Close the menu on an outside click or Escape.
document.addEventListener('click', (e) => {
  const menu = $('details.menu');
  if (menu.open && !menu.contains(e.target)) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('details.menu').open = false;
});

$('#import-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch { toast('That file isn’t an Outreach export.'); return; }
  const next = cleanStore(data);
  if (hasData() && !confirm('Replace what’s here with the imported file?')) return;
  store = next;
  save();
  render();
  toast(`Imported ${plural(store.targets.length, 'target')}.`);
});

// Another tab saved: pick up its changes when this one isn't mid-edit.
addEventListener('storage', (e) => {
  if (e.key !== STORE_KEY || ui.cur) return;
  load();
  render();
});

load();
render();
