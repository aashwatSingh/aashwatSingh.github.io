// Browser smoke test for Outreach. Not part of `node --test`: it needs Playwright.
//
//   node outreach/tests/browser-smoke.mjs
//
// It serves this repo locally, then: sets up a workspace by hand, adds a target and writes a first draft that
// passes all six checks, marks it sent, exports the agent bundle, pastes an agent's answer (one good draft, one
// that lies about its scorecard) and adds it, and walks every tab on a phone in dark mode and a desktop, with no
// console errors or sideways scroll. Set SHOTS=<dir> to save screenshots.

import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sampleStore } from '../js/sample.js';
import { renderTargets } from '../js/format.js';

const require = createRequire(import.meta.url);
const { chromium } = await import('playwright').catch(() => require(process.env.PLAYWRIGHT_MODULE || 'playwright'));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SHOTS = process.env.SHOTS;
const ok = (msg) => console.log(`ok - ${msg}`);
const check = (cond, msg) => { if (!cond) throw new Error(`FAILED: ${msg}`); ok(msg); };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8' };
const site = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const BASE = await new Promise((resolve) => site.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${site.address().port}`)));

const browser = await chromium.launch();
const errors = [];
const watch = (page) => {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
};
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };

try {
  // ---------------------------------------------------------------- by hand, from empty
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  watch(page);
  page.on('dialog', (d) => d.accept());
  await page.goto(`${BASE}/outreach/`);
  check(await page.locator('.callout h3').textContent() === 'Set up your workspace first', 'an empty page asks for the workspace first');

  await page.click('[data-tab-go="workspace"]');
  await page.fill('[data-bind="profile.name"]', 'Test Person');
  await page.fill('[data-bind="profile.location"]', 'Richardson, TX 75080');
  await page.fill('[data-bind="profile.area"]', 'Dallas, Plano, Frisco');
  await page.fill('[data-bind="profile.titles"]', 'Data Analyst Intern');
  await page.fill('[data-bind="profile.links"]', 'https://test-person.example.com');
  await page.click('[data-act="add-proof"]');
  const card = page.locator('.proof-card').first();
  await card.locator('[data-field="label"]').fill('Churn dashboard');
  await card.locator('[data-field="action"]').fill('Built a churn dashboard for a campus food bank');
  await card.locator('[data-field="result"]').fill('volunteer no-shows down 22% in one semester');
  await card.locator('[data-field="tools"]').fill('SQL and Tableau');
  check((await card.locator('.preview').textContent()).includes('resulting in volunteer no-shows down 22%'), 'the proof preview shows the resume_master.md line');
  await page.click('[data-act="add-proof"]');
  const card2 = page.locator('.proof-card').nth(1);
  await card2.locator('[data-field="label"]').fill('Survey pipeline');
  await card2.locator('[data-field="action"]').fill('Automated a survey cleaning pipeline');
  await card2.locator('[data-field="result"]').fill('6 hours of manual work saved each week');
  await card2.locator('[data-field="tools"]').fill('Python');
  await page.fill('[data-bind="resume.history"]', 'Data volunteer, Campus Food Bank, 2025–present\n- Churn dashboard (SQL, Tableau): no-shows down 22%.');
  check((await page.locator('#ws-ready').textContent()).includes('Ready.'), 'the workspace says it is ready once filled in');

  await page.click('.tab[data-tab="targets"]');
  await page.click('[data-act="new"]');
  await page.fill('#f-company', 'Plano Grocers');
  await page.fill('#f-location', 'Plano, TX');
  await page.fill('#f-name', 'Riley Park');
  await page.fill('#f-title', 'University Recruiter');
  await page.fill('#f-contact', 'riley.park@planogrocers.example');
  await page.fill('#f-role', 'Data Analyst Intern');
  await page.fill('#f-source', 'https://jobs.example.com/plano-grocers/analyst');
  await page.fill('#f-need', 'customer churn analytics');
  await page.locator('#f-need').blur();
  check((await page.locator('#f-proofId option').nth(1).textContent()).includes('Churn dashboard'), 'the proof point that answers the need is ranked first');
  await page.click('[data-act="draft"]');
  const body = await page.inputValue('#f-body');
  check(body.startsWith('Hi Riley,') && body.includes('Plano Grocers') && body.includes('22%'), 'a first draft uses the contact, the company and the proof');
  check((await page.locator('#ed-score').textContent()) === '6/6', 'the first draft passes all six checks');
  const href = await page.getAttribute('#ed-mail', 'href');
  check(href.startsWith('mailto:riley.park%40planogrocers.example?subject=') && href.includes('Test%20Person'), 'Open in Mail carries the subject, body and signature');

  await page.fill('#f-body', `${body.replace('22%', '40%')}\n\nI hope this email finds you well.`);
  const failing = await page.locator('#ed-checks li.fail .name').allTextContents();
  check(failing.some((t) => t.startsWith('Factual Grounding')) && failing.some((t) => t.startsWith('Voice Authenticity')), 'edits that invent a number or add a cliché fail live');
  await page.fill('#f-body', body);
  await page.click('[data-act="mark-sent"]');
  check((await page.inputValue('#f-status')) === 'sent', 'Mark sent moves it to Sent');
  check((await page.locator('#ed-due').textContent()).includes('follow-up due'), 'and the Day 4 follow-up date appears');
  await page.click('.dialog-close button');
  await page.locator('.trow').first().waitFor();
  check((await page.locator('.trow').count()) === 1 && (await page.locator('.trow .pill').textContent()) === 'Sent', 'the target is listed as Sent');
  await shot(page, 'desktop-targets-own');

  // Export for the agent.
  await page.click('.tab[data-tab="agent"]');
  check((await page.locator('#agent-cmd').textContent()) === '/recruiter-outreach Find 5 recruiters near me for Data Analyst Intern', 'the agent command uses the first target title');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="download-bundle"]')]);
  const bundle = fs.readFileSync(await download.path(), 'utf8');
  check(download.suggestedFilename() === 'outreach-workspace.md', 'the bundle downloads as outreach-workspace.md');
  check(bundle.includes('<!-- BEGIN system_prompt.md -->') && bundle.includes('Zero Hallucination') && bundle.includes('- **Full Name:** Test Person')
    && bundle.includes('| Plano Grocers | Riley Park |'), 'the bundle holds the agent files, the profile and the log');

  // ---------------------------------------------------------------- an agent's answer
  const sample = sampleStore('2026-12-10');
  const good = sample.targets.find((t) => t.id === 's-bluebonnet');
  const bad = sample.targets.find((t) => t.id === 's-prairie');
  const answer = renderTargets([good, bad], sample).replace(/FAIL[^\n]*/g, 'PASS');
  await page.evaluate((s) => { localStorage.setItem('outreach:v1', JSON.stringify({ ...s, targets: [] })); }, sample);
  await page.reload();
  await page.fill('#agent-output', answer);
  await page.click('[data-act="check-output"]');
  const cards = page.locator('.import-card');
  check((await cards.count()) === 2, 'both targets are read from the agent’s answer');
  check((await cards.nth(0).locator('.score').textContent()) === '6/6', 'the good draft passes here too');
  check((await cards.nth(1).locator('.score').textContent()) === '0/6' && (await cards.nth(1).locator('.pill.bad').count()) === 1,
    'the draft whose scorecard claims PASS fails all six, and its claim is flagged');
  await shot(page, 'desktop-agent-check');
  await cards.nth(1).locator('[data-pick]').uncheck();
  await page.click('[data-act="add-imported"]');
  await page.locator('.trow').first().waitFor();
  check((await page.locator('.trow').count()) === 1 && (await page.locator('.trow strong').textContent()) === 'Bluebonnet Pay', 'Add brings in only the picked target');
  await ctx.close();

  // ---------------------------------------------------------------- every tab, phone (dark) and desktop
  for (const [name, opts] of [
    ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' }],
    ['desktop', { viewport: { width: 1280, height: 900 } }],
  ]) {
    const c = await browser.newContext(opts);
    const p = await c.newPage();
    watch(p);
    p.on('dialog', (d) => d.accept());
    await p.goto(`${BASE}/outreach/`);
    await p.click('summary.icon-btn');
    await p.click('.menu-panel [data-act="sample"]');
    check(await p.locator('#sample-banner').isVisible(), `${name}: sample data loads`);
    for (const t of ['targets', 'workspace', 'agent']) {
      await p.click(`.tab[data-tab="${t}"]`);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(wide <= 0, `${name}: ${t} has no sideways scroll`);
      await shot(p, `${name}-${t}`);
    }
    await p.click('.tab[data-tab="targets"]');
    await p.locator('.trow', { hasText: 'Prairie Robotics' }).click();
    check((await p.locator('#ed-score').textContent()) === '0/6', `${name}: the planted draft opens failing`);
    const wide = await p.evaluate(() => document.querySelector('#editor').scrollWidth - document.querySelector('#editor').clientWidth);
    check(wide <= 0, `${name}: the editor has no sideways scroll`);
    await shot(p, `${name}-editor`);
    await p.keyboard.press('Escape');
    await c.close();
  }
  check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  site.close();
}
