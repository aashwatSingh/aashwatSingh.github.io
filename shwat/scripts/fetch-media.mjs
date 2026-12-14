#!/usr/bin/env node
// Downloads the official artwork, video thumbnails and artist photo into public/media.
// Sources: Deezer's cover CDN, YouTube's thumbnail CDN and the UnitedMasters artist page.
// Re-run after adding a release or video: `npm run fetch:media` (skips files that already exist; pass --force to refresh).
// Most of the videos are square, so YouTube pads their thumbnails with black bars: those are trimmed with sharp
// (installed with Next.js). `--trim` re-trims files already on disk.
// On a machine behind an HTTPS proxy with Node >= 22.21, run with NODE_USE_ENV_PROXY=1.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');
const retrim = process.argv.includes('--trim');

/** Crops symmetric black pillarbox bars from a video thumbnail. Returns the buffer unchanged when there are none. */
async function trimBars(buf) {
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { return buf; }
  const { data, info } = await sharp(buf).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const colMean = (x) => { let s = 0; for (let y = 0; y < height; y += 4) s += data[y * width + x]; return s / Math.ceil(height / 4); };
  let left = 0; while (left < width / 2 && colMean(left) <= 12) left++;
  let right = 0; while (right < width / 2 && colMean(width - 1 - right) <= 12) right++;
  const bar = Math.min(left, right);
  if (bar < 24) return buf;
  return sharp(buf).extract({ left: bar, top: 0, width: width - 2 * bar, height }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

const covers = {
  revamp: '5af8b03ef46889579662156f17dd3ab3',
  'armore-files-v1': '30c73a334bea3bed72f624ddf926402e',
  'armore-files-v2': '2989ead8d2e2308ac69dfc1ca5c50e15',
  'afv2-no-intro': '16c3c69e22c62542675ce8eefe8cb864',
  override: '5d8c32797e242faa1df88ffea26d6c90',
  nocturnal: '206010a009377c76ddb38df5ed71b0d9',
  'the-storm': '812d4c5cb65227f7472ca8e1f659ad4f',
  'by-myself': 'c1b0f8f7b9ac929d4a55e36e7225e063',
};

const videos = [
  'XC4xewu9cOg', 'fZkgYSt-pAU', 'tNDubrnWLtw', 'WKf9yINsmU8', 'yRLKtm1fUjw', 'zOcJD15s-7g', '-c3voOLmcLU',
  'SkHkYtKDMj4', '1oK6OsT3Cgs', '83L4zZ3hovk', 'ULTDSmj42GA', 'ZnaMhSX_FRA', '3_wYc7uBZKQ', '3PvCkAmOjDQ',
];

// Which of YouTube's three auto-captured frames (1-3) to use as a still.
const frames = {
  '-c3voOLmcLU': 2, '1oK6OsT3Cgs': 3, '83L4zZ3hovk': 2, SkHkYtKDMj4: 2,
  ULTDSmj42GA: 2, ZnaMhSX_FRA: 2, yRLKtm1fUjw: 2, 'zOcJD15s-7g': 2,
};

const jobs = [
  ...Object.entries(covers).map(([slug, md5]) => ({
    out: `public/media/covers/${slug}.jpg`,
    urls: [1400, 1000].map((s) => `https://cdn-images.dzcdn.net/images/cover/${md5}/${s}x${s}-000000-90-0-0.jpg`),
  })),
  ...videos.map((id) => ({
    out: `public/media/video/${id}.jpg`,
    urls: ['maxresdefault', 'sddefault', 'hqdefault'].map((q) => `https://i.ytimg.com/vi/${id}/${q}.jpg`),
  })),
  // Mid-video stills for the lyric videos, which share one uploaded thumbnail.
  ...Object.entries(frames).map(([id, n]) => ({
    out: `public/media/video/frames/${id}.jpg`,
    urls: [`https://i.ytimg.com/vi/${id}/maxres${n}.jpg`, `https://i.ytimg.com/vi/${id}/hq${n}.jpg`],
  })),
  {
    out: 'public/media/artist/profile.jpg',
    urls: ['https://united-masters.imgix.net/m9xA4gvLD2cZ?w=2000&q=90&fm=jpg'],
  },
];

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

if (retrim) {
  for (const job of jobs.filter((j) => j.out.startsWith('public/media/video/'))) {
    const dest = path.join(root, job.out);
    if (!(await exists(dest))) continue;
    const before = await fs.readFile(dest);
    const after = await trimBars(before);
    if (after !== before) { await fs.writeFile(dest, after); console.log(`trim ${job.out}`); }
  }
  process.exit(0);
}

let failed = 0;
for (const job of jobs) {
  const dest = path.join(root, job.out);
  if (!force && (await exists(dest))) continue;
  await fs.mkdir(path.dirname(dest), { recursive: true });
  let ok = false;
  for (const url of job.urls) {
    try {
      const res = await fetch(url);
      // YouTube serves a 120x90 grey placeholder with 404 for missing sizes.
      if (!res.ok) continue;
      let buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 5000) continue;
      if (job.out.startsWith('public/media/video/')) buf = await trimBars(buf);
      await fs.writeFile(dest, buf);
      console.log(`ok   ${job.out}  (${Math.round(buf.length / 1024)} KB)  ${url}`);
      ok = true;
      break;
    } catch (err) {
      console.warn(`warn ${url}: ${err.message}`);
    }
  }
  if (!ok) { failed++; console.warn(`MISS ${job.out}`); }
}
if (failed) {
  console.warn(`${failed} file(s) could not be downloaded; the site shows a generated placeholder for them.`);
}
