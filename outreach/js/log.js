// The outreach log: who was contacted when, the Day 4 follow-up, and the 30-day rule against
// writing to the same company twice in a month.

export const FOLLOWUP_DAYS = 4;
export const DEDUPE_DAYS = 30;
// After the follow-up, a thread that stays quiet this long is suggested for "No response".
export const QUIET_DAYS = 10;

const DAY = 864e5;
export const dayMs = (key) => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10));
export const keyOfMs = (ms) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (key, n) => keyOfMs(dayMs(key) + n * DAY);
export const daysBetween = (a, b) => Math.round((dayMs(b) - dayMs(a)) / DAY);

/** Today's date in the user's own time zone, as YYYY-MM-DD. */
export function todayKey(now = new Date()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Four days after sending; a date that lands on a weekend moves to Monday, when recruiters read mail. */
export function followupDue(target) {
  if (target.status !== 'sent' || !target.sentOn) return '';
  let due = addDays(target.sentOn, FOLLOWUP_DAYS);
  const dow = new Date(dayMs(due)).getUTCDay();
  if (dow === 6) due = addDays(due, 2);
  if (dow === 0) due = addDays(due, 1);
  return due;
}

/** A company's name reduced to what identifies it: "Acme Corp, Inc." and "acme" meet. */
export function companyKey(name) {
  return String(name || '').toLowerCase().replace(/&/g, ' and ')
    .replace(/\b(inc|llc|ltd|corp|corporation|co|company|plc|lp|llp|the|group|holdings)\b\.?/g, ' ')
    .replace(/[^a-z0-9]+/g, '');
}

/** The most recent time this company was emailed within the last 30 days, other than this target. */
export function recentContact(targets, target, today) {
  const key = companyKey(target.company);
  if (!key) return null;
  let best = null;
  for (const t of targets) {
    if (t.id === target.id || companyKey(t.company) !== key || !t.sentOn) continue;
    const ago = daysBetween(t.sentOn, today);
    if (ago < 0 || ago > DEDUPE_DAYS) continue;
    if (!best || t.sentOn > best.sentOn) best = t;
  }
  return best;
}

/** Companies emailed in the last 30 days, newest first. */
export function contactedRecently(targets, today) {
  const seen = new Map();
  for (const t of targets) {
    if (!t.sentOn) continue;
    const ago = daysBetween(t.sentOn, today);
    if (ago < 0 || ago > DEDUPE_DAYS) continue;
    const key = companyKey(t.company);
    if (!seen.has(key) || t.sentOn > seen.get(key).sentOn) seen.set(key, t);
  }
  return [...seen.values()].sort((a, b) => b.sentOn.localeCompare(a.sentOn));
}

/** What needs doing today: follow-ups due or overdue, and quiet threads to close out. */
export function dueItems(targets, today) {
  const items = [];
  for (const t of targets) {
    const due = followupDue(t);
    if (due && due <= today) items.push({ kind: 'followup', target: t, due, late: daysBetween(due, today) });
    if (t.status === 'followed-up' && t.followedOn && daysBetween(t.followedOn, today) >= QUIET_DAYS) {
      items.push({ kind: 'quiet', target: t, due: addDays(t.followedOn, QUIET_DAYS), late: daysBetween(t.followedOn, today) - QUIET_DAYS });
    }
  }
  return items.sort((a, b) => a.due.localeCompare(b.due));
}

export function stats(targets, today) {
  const sent = targets.filter((t) => t.sentOn);
  const replied = sent.filter((t) => ['replied', 'call'].includes(t.status));
  return {
    drafted: targets.filter((t) => t.status === 'drafted').length,
    sent: sent.length,
    sentThisWeek: sent.filter((t) => { const d = daysBetween(t.sentOn, today); return d >= 0 && d < 7; }).length,
    replied: replied.length,
    calls: targets.filter((t) => t.status === 'call').length,
    replyRate: sent.length ? replied.length / sent.length : null,
    due: dueItems(targets, today).filter((i) => i.kind === 'followup').length,
  };
}

/** Moves a target to a new status, stamping the dates the log needs. */
export function setStatus(target, status, today) {
  const t = { ...target, status, updated: new Date().toISOString() };
  if (status === 'sent' && !t.sentOn) t.sentOn = today;
  if (status === 'followed-up') {
    if (!t.sentOn) t.sentOn = today;
    if (!t.followedOn) t.followedOn = today;
  }
  if (status === 'drafted') { t.sentOn = ''; t.followedOn = ''; }
  return t;
}
