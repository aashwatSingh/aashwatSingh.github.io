import type { ContactChannel, SocialLink } from "./types";

/**
 * ARTIST PROFILE.
 *
 * The biography uses only facts that can be checked against the streaming services and the official
 * YouTube channel: release titles, dates, track order and credited features. No numbers, awards,
 * quotes or press claims. Update it when something new is verifiable.
 *
 * Contacts and handles that could not be verified are `null`; they are hidden everywhere until filled.
 */

export const artist = {
  name: "SHWAT ZPYTFXRE",
  shortName: "SHWAT",
  location: "Dallas–Fort Worth, Texas",
  locationShort: "DFW, TX",
  region: "Texas",
  country: "US",
  genres: ["Hip-hop", "Rap", "Underground rap"],
  /** Used for meta descriptions and the press one-liner. */
  oneLiner:
    "SHWAT ZPYTFXRE is a hip-hop artist from Dallas–Fort Worth, Texas, whose records pair underground rap with the language of corrupted and recovered files.",
  bio: {
    short:
      "SHWAT ZPYTFXRE is a hip-hop artist from the Dallas–Fort Worth area of Texas. The records pair underground rap with the language of machines: corrupted files, armored systems, overrides. Since the first single, REVAMP, in 2024, SHWAT ZPYTFXRE has released the two-volume ARMORE FILES project and a run of 2026 singles: OVERRIDE, NOCTURNAL, THE STORM and BY MYSELF. The next album, 808 WATT, is on the way.",
    long: [
      "SHWAT ZPYTFXRE makes rap that sounds recovered from a damaged drive. Working out of the Dallas–Fort Worth area, the artist builds songs where underground hip-hop meets technology and digital distortion, and that world of corrupted files, armored systems and late-night transmissions runs through the titles, the cover art and the visuals.",
      "The catalogue starts with REVAMP, a single released in September 2024. ARMORE FILES (V1) followed in March 2025: an eight-track project that moves from the opener ARISE through REVOLT with Lil Switch and two songs with Tnsisaiah, GOTTA KNOW and SUBURBAN DEMON, before it shuts down on a closing track called CORRUPT_FILE. One of its tracks, CITY CLEAR, has a music video: CITY CLEAR.mp4.",
      "ARMORE FILES (V2), released on October 31, 2025, answers that ending. RESTORED_FILE sits near its center, and read in sequence the two volumes form an arc from a corrupted file to a restored one. Around it, V2 widens the frame with 3 AM IN DALLAS, UFO with Aytad and PROMSIE with Dolla Tez. A standalone cut, AFV2 (NO INTRO), arrived a week later.",
      "2026 brought a single-by-single rhythm: OVERRIDE in June, NOCTURNAL in July, THE STORM in August and BY MYSELF in September, each of the first three with a visualizer. The music is released independently through UnitedMasters and streams on Spotify, Apple Music, Audiomack and other major services.",
      "Next up is 808 WATT, a new album. Its title is out; everything else stays under wraps until release.",
    ],
  },
  /** The CORRUPT_FILE → RESTORED_FILE concept, shown on the home and profile pages. */
  concept: {
    corrupt: {
      file: "CORRUPT_FILE",
      release: "armore-files-v1",
      position: "ARMORE FILES (V1) · TRACK 08 · CLOSER",
      line: "Volume one ends on a corrupted file.",
    },
    restored: {
      file: "RESTORED_FILE",
      release: "armore-files-v2",
      position: "ARMORE FILES (V2) · TRACK 05 · CENTER",
      line: "Volume two puts the repair at its center.",
    },
  },
  photo: {
    src: "/media/artist/profile.jpg",
    width: 2000,
    height: 1500,
    alt: "SHWAT ZPYTFXRE at night, silhouetted against a park lit by street lamps, a blue beam of light cutting across the frame.",
  },
} as const;

export const socials: SocialLink[] = [
  { id: "spotify", label: "Spotify", handle: "SHWAT ZPYTFXRE", url: "https://open.spotify.com/artist/00lL6qDCkLaoISzxxKjWip" },
  { id: "apple", label: "Apple Music", handle: "SHWAT ZPYTFXRE", url: "https://music.apple.com/us/artist/shwat-zpytfxre/1850080168" },
  { id: "youtube", label: "YouTube", handle: "@shwat_zpytfxre", url: "https://www.youtube.com/@shwat_zpytfxre" },
  { id: "audiomack", label: "Audiomack", handle: "shwat-zpytfxre", url: "https://audiomack.com/shwat-zpytfxre" },
  { id: "deezer", label: "Deezer", handle: "SHWAT ZPYTFXRE", url: "https://www.deezer.com/artist/344850981" },
  { id: "unitedmasters", label: "UnitedMasters", handle: "zpytfxre", url: "https://unitedmasters.com/a/zpytfxre" },
  // Not verified yet: fill in the handle and url to show them.
  { id: "instagram", label: "Instagram", handle: null, url: null },
  { id: "tiktok", label: "TikTok", handle: null, url: null },
];

export const contacts: ContactChannel[] = [
  { id: "booking", label: "Booking", description: "Shows, festivals, appearances.", email: null },
  { id: "collaborations", label: "Collaborations", description: "Features, production, visuals.", email: null },
  { id: "business", label: "Business", description: "Brands, licensing, management.", email: null },
  { id: "press", label: "Press", description: "Interviews, premieres, features.", email: null },
];
