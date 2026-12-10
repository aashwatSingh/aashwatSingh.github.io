#!/usr/bin/env node
// Outreach from the command line: the same 6-point checker the page uses, for agent runs
// (the /recruiter-outreach Claude Code skill calls it before showing any draft).
//
//   node scripts/outreach.mjs init [dir]                     blank workspace files (default outreach/workspace, kept out of git)
//   node scripts/outreach.mjs status <workspace>             what the workspace is still missing
//   node scripts/outreach.mjs contacted <workspace>          companies emailed in the last 30 days (skip them)
//   node scripts/outreach.mjs check <workspace> <drafts.md>  the Verification Scorecard for every target; exit 1 on any FAIL
//
// Options: --today YYYY-MM-DD (for the 30-day rule), --json (machine-readable check results).
// <workspace> is a bundle exported from the page (Agent → Export for agent) or a folder holding
// user_profile.md, resume_master.md, voice_and_style.md and outreach_log.md.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptyStore, readiness } from '../outreach/js/store.js';
import { parseBundle, workspaceFromFiles, renderWorkspace, WORKSPACE_FILES } from '../outreach/js/workspace.js';
import { parseAgentOutput } from '../outreach/js/format.js';
import { verify } from '../outreach/js/rubric.js';
import { contactedRecently, todayKey } from '../outreach/js/log.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadWorkspace(where) {
  const stat = fs.statSync(where);
  const files = {};
  if (stat.isDirectory()) {
    for (const name of WORKSPACE_FILES) {
      const file = path.join(where, name);
      if (fs.existsSync(file)) files[name] = fs.readFileSync(file, 'utf8');
    }
  } else Object.assign(files, parseBundle(fs.readFileSync(where, 'utf8')));
  if (!Object.keys(files).some((f) => WORKSPACE_FILES.includes(f))) {
    throw new Error(`${where} holds no workspace files. Export one from the Outreach page (Agent → Export for agent), or run "init".`);
  }
  return workspaceFromFiles(files);
}

/** Checks every target in an agent's answer. Returns { results, pass }. */
export function checkDrafts(store, md, today) {
  const targets = parseAgentOutput(md, store).map((t, i) => ({ ...t, id: `draft-${i + 1}`, status: 'drafted' }));
  const results = targets.map((t, i) => ({ n: i + 1, target: t, report: verify(t, store, { today, targets: store.targets }) }));
  return { results, pass: results.length > 0 && results.every((r) => r.report.pass && !r.report.warnings.length) };
}

function formatCheck({ results }) {
  const lines = [];
  for (const { n, target: t, report: r } of results) {
    lines.push(`Target #${n}: ${t.company} — ${t.name || '?'} (${t.title || '?'}): ${r.passed}/6 ${r.pass ? 'PASS' : 'FAIL'} (email ${r.words} words, follow-up ${r.followupWords})`);
    for (const c of r.checks) {
      lines.push(`  ${c.pass ? '✓' : '✗'} ${c.label}${c.pass ? '' : ': FAIL'}`);
      for (const note of c.notes) lines.push(`      - ${note}`);
    }
    for (const w of r.warnings) lines.push(`  ! ${w}`);
    if (t.agentScore) lines.push(`  (the draft's own scorecard said ${t.agentScore})`);
    lines.push('');
  }
  const ok = results.filter((r) => r.report.pass && !r.report.warnings.length).length;
  lines.push(results.length ? `${ok} of ${results.length} drafts pass all six checks.` : 'No targets found. Use the Standard Output Format ("### Target #1: Company — Name (Title)").');
  return lines.join('\n');
}

function main(argv) {
  const args = argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
  const json = args.includes('--json');
  if (json) args.splice(args.indexOf('--json'), 1);
  const today = flag('--today') || todayKey();
  const [cmd, a, b] = args;

  if (cmd === 'init') {
    const dir = path.resolve(a || path.join(ROOT, 'outreach/workspace'));
    fs.mkdirSync(dir, { recursive: true });
    const files = renderWorkspace(emptyStore());
    for (const [name, text] of Object.entries(files)) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) { console.log(`kept     ${path.relative(process.cwd(), file)} (already there)`); continue; }
      fs.writeFileSync(file, text);
      console.log(`created  ${path.relative(process.cwd(), file)}`);
    }
    console.log('\nFill in the [bracketed placeholders], or export a filled workspace from the Outreach page instead.');
    return 0;
  }
  if (cmd === 'status' && a) {
    const store = loadWorkspace(a);
    const { ready, missing } = readiness(store);
    const n = store.targets.length;
    console.log(ready ? `Ready: ${store.resume.proofs.length} proof points, ${n} ${n === 1 ? 'person' : 'people'} in the log.` : `Missing: ${missing.join(', ')}.`);
    return ready ? 0 : 1;
  }
  if (cmd === 'contacted' && a) {
    const recent = contactedRecently(loadWorkspace(a).targets, today);
    if (!recent.length) console.log('Nobody emailed in the last 30 days.');
    for (const t of recent) console.log(`${t.sentOn}  ${t.company}  (${t.name || 'unknown contact'})`);
    return 0;
  }
  if (cmd === 'check' && a && b) {
    const store = loadWorkspace(a);
    const out = checkDrafts(store, fs.readFileSync(b, 'utf8'), today);
    if (json) {
      console.log(JSON.stringify(out.results.map(({ n, target, report }) => ({
        n, company: target.company, name: target.name, pass: report.pass, words: report.words, followupWords: report.followupWords,
        checks: report.checks.map(({ label, pass, notes }) => ({ label, pass, notes })), warnings: report.warnings,
      })), null, 2));
    } else console.log(formatCheck(out));
    return out.pass ? 0 : 1;
  }
  console.error(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}
