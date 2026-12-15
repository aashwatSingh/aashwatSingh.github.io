# SHWAT ZPYTFXRE — official site

The website of SHWAT ZPYTFXRE, an underground hip-hop artist from Dallas–Fort Worth, Texas, built as an
encrypted archive. It has a WebGL hero, the discography as a corrupted file system with 30-second
previews, a visuals gallery, a profile, an electronic press kit, a contact page and a hidden terminal.
The site leads with the next album, **808 WATT**, as an encrypted incoming file (`/808-watt`).

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion ·
React Three Fiber · Lenis · Zustand · Zod.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server. Placeholders show, and the contact form runs in mock mode. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run lint` / `npm run typecheck` | ESLint, and TypeScript without emitting. |
| `npm test` | Unit tests (Vitest): data integrity, contact schema, terminal commands, the 808 WATT data and kick. |
| `npm run test:e2e` | Playwright end-to-end run against a production server (build first). Add `-- --dev` for development expectations. |
| `npm run fetch:media` | Re-downloads artwork, video thumbnails and the artist photo into `public/media`. |

## Where the content lives

All content is in `src/data/`, and the pages read nothing else. Change a file there and every page,
the press kit, the sitemap and the structured data follow.

| File | Holds |
| --- | --- |
| `upcoming.ts` | The next album, 808 WATT: title and type, plus release date, pre-save link, cover and teaser video once announced. |
| `artist.ts` | Name, location, short and long bio, the profile photo, social links and contact addresses. |
| `releases.ts` | Every release: title (exactly as distributed), date, cover, UPC, ℗/©, platform links, tracks with ISRCs, features and credits. |
| `videos.ts` | YouTube uploads: the music video (CITY CLEAR.mp4; only titles ending in `.mp4` count as music videos), visualizers, lyric videos and the Short. |
| `media.ts` | Press photos, promo photography and behind-the-scenes slots. |
| `press.ts` | Press coverage. It is empty: only verified articles belong here. |

To add a release, append it to `releases.ts`, add its cover hash to `scripts/fetch-media.mjs` and run
`npm run fetch:media`.

### 808 WATT (the next album)

The home page, the nav, the archive, the footer, the boot sequence and the terminal all point to
`/808-watt`, a teaser page built around an oscilloscope tracing an 808 kick at 140 BPM, a power meter
and a **PUSH 808 W** button that plays a synthesised 808 (Web Audio, no album audio). Only the title and
the fact that it is an album are on the site; everything else reads as encrypted or `[REDACTED]`.

Fill these in `src/data/upcoming.ts` when they are public:

| Field | What changes |
| --- | --- |
| `releaseDate` | `"YYYY-MM-DD"` (midnight in Dallas) or a full ISO time. `[REDACTED]` becomes a live countdown on the teaser and the home hero. |
| `presaveUrl` | A **PRE-SAVE** button appears next to Follow on Spotify and Subscribe on YouTube. |
| `cover` | Path under `public/`, e.g. `/media/covers/808-watt.jpg`. Replaces the locked cover tile. |
| `teaserVideoId` | Add the video to `videos.ts` first, then set its id: it replaces the hex dump on the teaser. |

On release day, add the album to `releases.ts` like any other release; the countdown on the teaser
switches to OUT NOW by itself.

### Placeholders

Anything not verified yet is `null`, or is marked `placeholder: true`. In development it shows as a pink,
hatched **DEV PLACEHOLDER** block. In production it is hidden, and so is any section left empty. To preview
placeholders in a production build, set `NEXT_PUBLIC_SHOW_PLACEHOLDERS=1`.

Still to fill in:

- [ ] Booking, collaborations, business and press emails (`contacts` in `artist.ts`). The contact page and the EPK show them once set.
- [ ] Instagram and TikTok handles and URLs (`socials` in `artist.ts`).
- [ ] Photo credit for the profile photo (`artist.photo.credit`).
- [ ] High-resolution press photos, promo photography and behind-the-scenes stills (`media.ts`). Put the files in `public/media/` and set `src`.
- [ ] Mixing/mastering and artwork credits (`releases.ts`).
- [ ] Press coverage, only articles that can be linked (`press.ts`).
- [ ] 808 WATT release date, pre-save link, cover and teaser (`upcoming.ts`). The pre-save slot shows as a placeholder in development.

## Previews

Every track has a play button. To use the artist's own clip, put it at `public/audio/<ISRC>.mp3` and set
`preview: "/audio/<ISRC>.mp3"` on that track in `releases.ts`. Tracks without one go through
`/api/preview/<ISRC>`, which looks up Deezer's official 30-second preview and redirects to it. The player
credits it "Preview via Deezer" and links to the full track. The route only accepts ISRCs from `releases.ts`.

## Contact form

The form posts to `/api/contact`, which validates with the same Zod schema as the browser, applies a
honeypot and a per-IP rate limit, and sends through [Resend](https://resend.com).

| Variable | |
| --- | --- |
| `RESEND_API_KEY` | Resend API key. |
| `CONTACT_TO_EMAIL` | Where inquiries go. |
| `CONTACT_FROM_EMAIL` | Sender on a domain verified in Resend, e.g. `SHWAT ZPYTFXRE <site@yourdomain.com>`. |

Without all three, development logs submissions instead of sending them, and **production hides the
form**: the contact page then lists the official channels only.

## Deploying on Vercel

1. Import this repository in Vercel and set **Root Directory** to `shwat`. The framework is detected as Next.js.
2. Add the environment variables: the three above, plus `NEXT_PUBLIC_SITE_URL` (e.g. `https://shwatzpytfxre.com`) for canonical URLs, Open Graph and the sitemap. Without it the site falls back to Vercel's production URL.
3. Deploy. Pages are prerendered. The preview and contact API routes and the per-release Open Graph images run on demand.

## Design system

- **Colours** (`src/app/globals.css`, `@theme`): obsidian `#050505`, abyss `#240046`, volt `#8B00FF`, signal `#FF0080`, bone `#EDEDED`, chrome `#A6A6A6`. Purple and pink are light sources and accents only.
- **Type:** Archivo Expanded Black for display, Instrument Serif italic for editorial lines, JetBrains Mono for every technical label.
- **Wordmark:** SVG outlines generated from Archivo by `scripts/build-brand.py` (fontTools + uharfbuzz), written to `src/components/brand/glyphs.ts` and `src/app/icon.svg`. The same outlines feed the press-kit logos (`/press/logos/*`) and the Open Graph images.
- **Effects:** film grain, scanlines and vignette are fixed layers. Glitch effects only run on hover, focus or a single burst. With `prefers-reduced-motion`, the boot sequence, smooth scrolling, the WebGL scene and all bursts are off.
- **Hero:** a full-screen shader (`src/components/hero/HeroScene.tsx`) warps the portrait with smoke, chromatic aberration and mouse light. A graded static image renders first and stays in place where WebGL is missing, where the GPU is a software rasteriser, under Save-Data or under reduced motion. Setting `localStorage["shwat:gl"] = "force"` overrides the software check for testing.

## Hidden features

- **Boot sequence:** about 2 seconds, on the first visit of a session. Skip it with Esc, any key or a click; turn it off for good in the footer.
- **Terminal:** press <kbd>`</kbd> or the `>_` button. Commands: `help`, `808` (the incoming album, with a kick), `decrypt <file>`, `play [title]`, `archive`/`ls`, `open <release>`, `watch [title]`, `about`, `socials`, `whoami`, `clear`, `override`, `restore`, `exit`. <kbd>Tab</kbd> completes, <kbd>↑</kbd>/<kbd>↓</kbd> browse history, <kbd>Esc</kbd> closes.
- **Override:** `override` switches the site to a corrupted pink theme for 45 seconds. The banner counts down and has a RESTORE button.

## Sources

Release data comes from the official distribution pages: Spotify, Deezer's public API, UnitedMasters
and Apple Music. Video data comes from the official YouTube channel. Nothing on the site is invented:
there are no streaming numbers, awards, quotes or unconfirmed collaborators.
