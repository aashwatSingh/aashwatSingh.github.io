#!/usr/bin/env node
/**
 * End-to-end checks with Playwright (Chromium).
 *
 *   npm run build && npm run test:e2e         production server on a free port (placeholders must be hidden)
 *   npm run test:e2e -- --dev                 dev server (placeholders visible, contact form in mock mode)
 *   BASE_URL=http://localhost:3000 npm run test:e2e -- --dev   use a server that is already running
 *
 * Playwright is not a project dependency: install it once with `npm i -g playwright && npx playwright install chromium`
 * (or set NODE_PATH to a folder that has it). Audio previews are served from a generated WAV, so no
 * network access to Deezer is needed.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "fflate";

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  console.error("Playwright is not installed. Run: npm i -g playwright && npx playwright install chromium");
  process.exit(2);
}
const { chromium, devices } = playwright;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEV = process.argv.includes("--dev");
const HEADED_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const ROUTES = ["/", "/808-watt", "/music", "/music/by-myself", "/music/armore-files-v1", "/visuals", "/about", "/press", "/press/one-sheet", "/contact"];

// ---------------------------------------------------------------------------------------------
// Tiny runner

const results = [];
async function test(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ok   ${name} (${Date.now() - t0} ms)`);
  } catch (err) {
    results.push({ name, ok: false, err });
    console.log(`  FAIL ${name}\n       ${String(err?.message ?? err).split("\n").join("\n       ")}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// ---------------------------------------------------------------------------------------------
// Server

async function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function startServer() {
  if (process.env.BASE_URL) return { base: process.env.BASE_URL.replace(/\/$/, ""), stop: () => {} };
  const port = await freePort();
  const args = DEV ? ["next", "dev", "-p", String(port)] : ["next", "start", "-p", String(port)];
  // Own process group, so stopping it also stops the next-server child that npx starts.
  const child = spawn("npx", args, { cwd: root, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"], detached: true });
  const kill = () => {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  };
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(base + "/robots.txt");
      if (res.ok) return { base, stop: kill };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  kill();
  throw new Error(`Server did not start:\n${log}`);
}

/** A short 440 Hz WAV, served in place of the 30-second previews. */
function wavFixture(seconds = 6, rate = 8000) {
  const n = seconds * rate;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 4000), 44 + i * 2);
  return buf;
}

// ---------------------------------------------------------------------------------------------

const IGNORED_CONSOLE = [/Download the React DevTools/, /\[HMR\]/, /\[Fast Refresh\]/, /GL Driver Message/, /GPU stall/];

function watchConsole(page) {
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !IGNORED_CONSOLE.some((re) => re.test(m.text()))) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

async function main() {
  const { base, stop } = await startServer();
  console.log(`e2e against ${base} (${DEV ? "development" : "production"} expectations)\n`);
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const desktop = { viewport: { width: 1440, height: 900 } };
  const wav = wavFixture();

  try {
    // --- Routes -------------------------------------------------------------------------------
    await test("every route loads without console errors", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      for (const route of ROUTES) {
        const res = await page.goto(base + route, { waitUntil: "networkidle" });
        assert(res?.status() === 200, `${route} returned ${res?.status()}`);
        assert((await page.locator("h1").count()) >= 1, `${route} has no h1`);
      }
      assert(errors.length === 0, `console errors:\n${errors.join("\n")}`);
      await ctx.close();
    });

    await test("unknown routes return the 404 file", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      const res = await page.goto(base + "/no-such-file", { waitUntil: "networkidle" });
      assert(res?.status() === 404, `status ${res?.status()}`);
      assert(/FILE NOT FOUND/i.test(await page.locator("body").innerText()), "404 copy missing");
      await ctx.close();
    });

    await test("metadata routes respond", async () => {
      for (const [p, type] of [
        ["/sitemap.xml", "xml"],
        ["/robots.txt", "text/plain"],
        ["/manifest.webmanifest", "json"],
        ["/icon.svg", "svg"],
        ["/apple-icon", "image/png"],
        ["/opengraph-image", "image/png"],
        ["/music/the-storm/opengraph-image", "image/png"],
        ["/808-watt/opengraph-image", "image/png"],
      ]) {
        const res = await fetch(base + p);
        assert(res.ok, `${p} returned ${res.status}`);
        assert((res.headers.get("content-type") ?? "").includes(type), `${p} content-type ${res.headers.get("content-type")}`);
      }
    });

    await test("JSON-LD: MusicGroup site-wide, MusicAlbum on releases", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      const types = async (route) => {
        await page.goto(base + route);
        const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
        return blocks.map((b) => JSON.parse(b)["@type"]);
      };
      assert((await types("/")).includes("MusicGroup"), "home has no MusicGroup");
      const release = await types("/music/armore-files-v2");
      assert(release.includes("MusicAlbum"), `release types: ${release}`);
      await ctx.close();
    });

    // --- Placeholders -------------------------------------------------------------------------
    await test(DEV ? "development shows labelled placeholders" : "production hides every placeholder", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      let total = 0;
      for (const route of ROUTES) {
        await page.goto(base + route);
        const n = await page.locator(".dev-placeholder").count();
        const text = /DEV PLACEHOLDER/i.test(await page.locator("body").innerText());
        if (!DEV) assert(n === 0 && !text, `${route} shows ${n} placeholder(s)`);
        total += n;
      }
      if (DEV) assert(total > 0, "no placeholders rendered in development");
      await ctx.close();
    });

    // --- Boot sequence ------------------------------------------------------------------------
    await test("boot sequence plays once per session and Esc skips it", async () => {
      const ctx = await browser.newContext({ ...desktop, userAgent: HEADED_UA });
      const page = await ctx.newPage();
      await page.goto(base + "/");
      assert(await page.evaluate(() => document.documentElement.hasAttribute("data-boot")), "boot did not start");
      await page.locator(".boot").waitFor({ state: "visible" });
      // The skip button takes focus once the page has hydrated and the key handler is live. A slow
      // hydration (dev server) can land after the intro has already ended on its own; then it must
      // have released the page.
      const live = await page.waitForFunction(
        () => (document.activeElement?.closest(".boot") ? "focused" : !document.documentElement.hasAttribute("data-boot") ? "ended" : null),
        null,
        { timeout: 8000 },
      );
      const state = await live.jsonValue();
      assert(DEV || state === "focused", "boot ended before the page hydrated");
      if (state === "focused") {
        await page.keyboard.press("Escape");
        await page.waitForFunction(() => !document.documentElement.hasAttribute("data-boot"), null, { timeout: 2000 });
      }
      await page.reload();
      assert(!(await page.evaluate(() => document.documentElement.hasAttribute("data-boot"))), "boot replayed in the same session");
      await ctx.close();
    });

    await test("boot sequence is skipped with reduced motion", async () => {
      const ctx = await browser.newContext({ ...desktop, userAgent: HEADED_UA, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/");
      assert(!(await page.evaluate(() => document.documentElement.hasAttribute("data-boot"))), "boot ran with reduced motion");
      await ctx.close();
    });

    // --- Archive ------------------------------------------------------------------------------
    await test("archive: arrow keys move between files, Enter opens the modal, Esc closes it", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      await page.goto(base + "/music", { waitUntil: "networkidle" });
      const rows = page.locator("[data-row]");
      await rows.first().focus();
      await page.keyboard.press("ArrowDown");
      const second = await rows.nth(1).getAttribute("href");
      assert((await page.evaluate(() => document.activeElement?.getAttribute("href"))) === second, "ArrowDown did not move focus");
      await page.keyboard.press("Enter");
      const dialog = page.locator('dialog[aria-label="Release file"]');
      await dialog.waitFor({ state: "visible" });
      await page.waitForURL(`**${second}`);
      assert((await dialog.locator("h2").first().innerText()).length > 0, "release title missing");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await page.waitForURL("**/music");
      await ctx.close();
    });

    // --- Player -------------------------------------------------------------------------------
    await test("preview player: LISTEN NOW plays, survives navigation, pauses", async () => {
      const ctx = await browser.newContext(desktop);
      await ctx.route(/\/api\/preview\/|\/audio\//, (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      await page.goto(base + "/", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: /LISTEN NOW/ }).click();
      const dock = page.getByRole("region", { name: "Preview player" });
      await dock.waitFor({ state: "visible" });
      await dock.getByRole("button", { name: "Pause" }).waitFor({ timeout: 5000 });
      assert((await dock.locator("canvas").count()) === 1, "waveform canvas missing");
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /ARCHIVE/ }).click();
      await page.waitForURL("**/music");
      await dock.getByRole("button", { name: "Pause" }).waitFor({ timeout: 3000 });
      await dock.getByRole("button", { name: "Pause" }).click();
      await dock.getByRole("button", { name: "Play" }).waitFor({ timeout: 3000 });
      assert(errors.length === 0, `console errors:\n${errors.join("\n")}`);
      await ctx.close();
    });

    await test("preview route only serves catalogue ISRCs", async () => {
      const res = await fetch(base + "/api/preview/NOTAREALISRC", { redirect: "manual" });
      assert(res.status === 404, `status ${res.status}`);
    });

    // --- Terminal -----------------------------------------------------------------------------
    await test("terminal: help, ls, override, restore, clear, Esc", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      await page.goto(base + "/", { waitUntil: "networkidle" });
      const term = page.locator('dialog[aria-label="Terminal"]');
      const log = term.getByRole("log");
      const input = page.locator("#terminal-input");
      const run = async (cmd) => {
        if (!(await term.isVisible())) await page.getByRole("button", { name: "Open terminal" }).first().click();
        await input.fill(cmd);
        await input.press("Enter");
      };
      await page.locator("body").press("`");
      await term.waitFor({ state: "visible" });
      await run("help");
      assert(/override/i.test(await log.innerText()), "help does not list override");
      await run("ls");
      assert(/REVAMP/.test(await log.innerText()), "ls does not list the archive");
      await run("override");
      await page.waitForFunction(() => document.documentElement.dataset.theme === "override");
      await page.getByRole("status").filter({ hasText: "SYSTEM OVERRIDE ACTIVE" }).waitFor();
      await run("restore");
      await page.waitForFunction(() => !document.documentElement.dataset.theme);
      await run("clear");
      assert((await log.innerText()).trim() === "", "clear left output");
      await input.press("Escape");
      await term.waitFor({ state: "hidden" });
      await ctx.close();
    });

    // --- 808 WATT -----------------------------------------------------------------------------
    await test("808 WATT: home and nav lead to the teaser; the scope runs and PUSH fires an 808", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      // Count oscillators the page starts, to see the synthesised kick.
      await page.addInitScript(() => {
        window.__osc = 0;
        const orig = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          window.__osc += 1;
          return orig.call(this);
        };
      });
      await page.goto(base + "/", { waitUntil: "networkidle" });
      const primary = page.getByRole("navigation", { name: "Primary" }).getByRole("link").first();
      assert((await primary.getAttribute("href")) === "/808-watt", "808 WATT is not the first nav item");
      assert(/NEXT: 808 WATT/.test(await page.locator("#hero-title + div").innerText()), "hero does not announce 808 WATT");
      assert(!/LATEST TRANSMISSION/.test(await page.locator("main").innerText()), "home still leads with the latest release");
      await primary.click();
      await page.waitForURL("**/808-watt");
      const h1 = await page.locator("#watt-title").innerText();
      assert(/808/.test(h1) && /WATT/.test(h1), `h1: ${h1}`);
      assert(/\[REDACTED\]/.test(await page.locator("main").innerText()), "release date is not redacted");
      const readout = page.locator("main").getByText(/^\d{4} W$/).first();
      await page.locator("main canvas").first().scrollIntoViewIfNeeded();
      await page.waitForFunction(() => [...document.querySelectorAll("main span")].some((s) => /^0[1-9]\d{2} W$|^0\d[1-9]\d W$/.test(s.textContent ?? "")), null, { timeout: 3000 });
      // Record the readout's peak inside the page: the surge only lasts a few frames.
      await readout.evaluate((el) => {
        window.__peak = 0;
        new MutationObserver(() => {
          window.__peak = Math.max(window.__peak, Number((el.textContent ?? "").replace(/\D/g, "")));
        }).observe(el, { childList: true, characterData: true, subtree: true });
      });
      await page.getByRole("button", { name: /PUSH 808 W/ }).first().click();
      await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
      const surged = await page.waitForFunction(() => window.__peak >= 700, null, { timeout: 3000 }).then(() => true, () => false);
      assert(surged, `PUSH did not surge the meter (peak ${await page.evaluate(() => window.__peak)} W)`);
      assert(errors.length === 0, `console errors:\n${errors.join("\n")}`);
      await ctx.close();
    });

    await test("808 WATT: reduced motion draws the scope once; terminal knows the file", async () => {
      const ctx = await browser.newContext({ ...desktop, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/808-watt", { waitUntil: "networkidle" });
      const readout = page.locator("main").getByText(/^\d{4} W$/).first();
      const a = await readout.innerText();
      await page.waitForTimeout(400);
      assert(a === (await readout.innerText()) && a !== "0000 W", `readout animates under reduced motion (${a})`);
      const term = page.locator('dialog[aria-label="Terminal"]');
      await page.locator("body").press("`");
      await term.waitFor({ state: "visible" });
      const input = page.locator("#terminal-input");
      await input.fill("decrypt 808_watt");
      await input.press("Enter");
      assert(/ACCESS DENIED/.test(await term.getByRole("log").innerText()), "decrypt did not refuse");
      await input.fill("ls");
      await input.press("Enter");
      assert(/808_WATT\/.*ENCRYPTED/.test(await term.getByRole("log").innerText()), "ls does not list 808_WATT/");
      await ctx.close();
    });

    await test("visuals: CITY CLEAR.mp4 is the only music video; visualizers are their own section", async () => {
      const ctx = await browser.newContext({ ...desktop, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/visuals", { waitUntil: "networkidle" });
      const mv = await page.locator("#music-video").innerText();
      assert(mv.includes("CITY CLEAR.mp4"), "music video section is missing CITY CLEAR.mp4 (with lowercase .mp4)");
      for (const t of ["THE STORM", "NOCTURNAL", "OVERRIDE"]) assert(!mv.includes(t), `${t} is shown as a music video`);
      const vis = await page.locator("#visualizers").innerText();
      for (const t of ["THE STORM", "NOCTURNAL", "OVERRIDE"]) assert(vis.includes(t), `${t} missing from visualizers`);
      assert(!vis.includes("CITY CLEAR"), "CITY CLEAR is listed as a visualizer");
      await page.goto(base + "/press", { waitUntil: "networkidle" });
      const press = await page.locator("#videos").innerText();
      assert(!/MUSIC VIDEOS/.test(press), "press kit still calls every video a music video");
      assert(/VISUALIZERS/.test(press), "press kit has no visualizers group");
      await ctx.close();
    });

    // --- Contact ------------------------------------------------------------------------------
    await test("contact form validates and submits (or is hidden until delivery is configured)", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      await page.goto(base + "/contact", { waitUntil: "networkidle" });
      const hasForm = (await page.locator("#message").count()) > 0;
      if (!hasForm) {
        assert(!DEV, "development should show the form in mock mode");
        const res = await fetch(base + "/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        assert(res.status === 503, `unconfigured API returned ${res.status}`);
        await ctx.close();
        return;
      }
      await page.getByRole("button", { name: /TRANSMIT/ }).click();
      await page.locator('#name[aria-invalid="true"]').waitFor();
      assert((await page.evaluate(() => document.activeElement?.id)) === "name", "focus did not move to the first error");
      await page.fill("#name", "E2E Test");
      await page.fill("#email", "e2e@example.com");
      await page.fill("#message", "Automated end-to-end test message. Please ignore.");
      await page.getByRole("button", { name: /TRANSMIT/ }).click();
      await page.getByText("MESSAGE SENT").waitFor({ timeout: 5000 });
      await ctx.close();
    });

    // --- Press --------------------------------------------------------------------------------
    await test("press kit ZIP has bio, discography, links and logos", async () => {
      const res = await fetch(base + "/press/kit");
      assert(res.ok, `status ${res.status}`);
      assert((res.headers.get("content-type") ?? "").includes("zip"), "not a zip");
      const files = Object.keys(unzipSync(new Uint8Array(await res.arrayBuffer())));
      for (const f of ["bio.txt", "discography.txt", "links.txt", "README.txt"]) {
        assert(files.some((n) => n.endsWith("/" + f)), `missing ${f}`);
      }
      assert(files.some((n) => n.includes("/logos/") && n.endsWith(".svg")), "no logos");
      assert(files.some((n) => n.includes("/covers/") && n.endsWith(".jpg")), "no covers");
    });

    await test("every logo download on the press page resolves", async () => {
      const ctx = await browser.newContext(desktop);
      const page = await ctx.newPage();
      await page.goto(base + "/press");
      const hrefs = await page.locator('a[href^="/press/logos/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      assert(hrefs.length >= 12, `only ${hrefs.length} logo links`);
      for (const href of hrefs) {
        const res = await fetch(base + href);
        assert(res.ok, `${href} returned ${res.status}`);
      }
      await ctx.close();
    });

    // --- Mobile -------------------------------------------------------------------------------
    await test("iPhone 13: menu navigates, no horizontal overflow", async () => {
      const ctx = await browser.newContext({ ...devices["iPhone 13"] });
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      for (const route of ROUTES) {
        await page.goto(base + route, { waitUntil: "networkidle" });
        // Measure the layout itself, with the html overflow-x guard lifted.
        const overflow = await page.evaluate(() => {
          const html = document.documentElement;
          html.style.overflowX = "visible";
          const px = html.scrollWidth - html.clientWidth;
          html.style.overflowX = "";
          return px;
        });
        assert(overflow <= 0, `${route} overflows by ${overflow}px`);
      }
      await page.goto(base + "/");
      await page.getByRole("button", { name: /MENU/ }).click();
      const menu = page.locator('dialog[aria-label="Menu"]');
      await menu.waitFor({ state: "visible" });
      await menu.getByRole("link", { name: /ARCHIVE/ }).click();
      await page.waitForURL("**/music");
      await menu.waitFor({ state: "hidden" });
      assert(errors.length === 0, `console errors:\n${errors.join("\n")}`);
      await ctx.close();
    });
  } finally {
    await browser.close();
    stop();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
