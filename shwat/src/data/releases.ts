import type { Release } from "./types";

/**
 * THE ARCHIVE — every release, oldest first.
 *
 * Sources (checked December 2026):
 * - Titles, track order, features, release dates: Spotify artist discography.
 * - ISRC, UPC, label, exact durations, Deezer ids: Deezer public API.
 * - Apple Music album ids: UnitedMasters masterlinks and Apple Music.
 * - Audiomack urls: audiomack.com/shwat-zpytfxre.
 * Titles are kept exactly as distributed ("ARMORE FILES", "PROMSIE").
 *
 * To add a release: copy an entry, fill every field from the stores, run `npm run fetch:media`
 * after adding its Deezer cover hash to scripts/fetch-media.mjs, then `npm test`.
 */

const ARTIST = "SHWAT ZPYTFXRE";
const LABEL = "SHWAT ZPYTFXRE";
const DISTRIBUTOR = "UnitedMasters";

const mainCredit = { role: "Main artist", name: ARTIST, source: "Spotify credits" };
const pendingCredits = [
  { role: "Mixing / mastering", name: "Credit data pending", placeholder: true },
  { role: "Artwork", name: "Credit data pending", placeholder: true },
];

const spotifyAlbum = (id: string) => `https://open.spotify.com/album/${id}`;
const audiomack = (path: string) => `https://audiomack.com/shwat-zpytfxre/${path}`;
const deezerAlbum = (id: number) => `https://www.deezer.com/album/${id}`;
const masterlink = (slug: string) => `https://unitedmasters.com/m/${slug}`;

export const releases: Release[] = [
  {
    slug: "revamp",
    title: "REVAMP",
    type: "single",
    date: "2024-09-20",
    cover: "/media/covers/revamp.jpg",
    accent: "#3671A3",
    fileName: "REVAMP.wav",
    upc: "198886840657",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "The first file in the archive: a 2024 single, with an official lyric video.",
    links: {
      spotify: spotifyAlbum("2s0rXIPDpD3JFUtfFMuZim"),
      apple: "https://music.apple.com/us/album/revamp-single/6806710201",
      audiomack: audiomack("song/revamp"),
      deezer: deezerAlbum(1065419971),
      unitedmasters: masterlink("revamp-6"),
    },
    tracks: [
      { n: 1, title: "REVAMP", duration: 148, isrc: "QZNMX2654542", deezerId: 4252341141, spotifyId: "68vJmHCShAzEE4icRzpvuJ" },
    ],
    credits: [mainCredit, ...pendingCredits],
    videos: ["3_wYc7uBZKQ"],
  },
  {
    slug: "armore-files-v1",
    title: "ARMORE FILES (V1)",
    type: "album",
    date: "2025-03-22",
    cover: "/media/covers/armore-files-v1.jpg",
    accent: "#3663CD",
    fileName: "ARMORE_FILES_V1",
    upc: "199341574186",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "CORRUPT",
    summary: "Eight tracks that open on ARISE and shut down on CORRUPT_FILE.",
    links: {
      spotify: spotifyAlbum("3OwDL64iKAkV9JQEhlRW4z"),
      apple: "https://music.apple.com/us/album/armore-files-v1/6806661040",
      audiomack: audiomack("album/armore-files-v1"),
      deezer: deezerAlbum(1065328701),
      unitedmasters: masterlink("armore-files-v1"),
    },
    tracks: [
      { n: 1, title: "ARISE", duration: 142, isrc: "QZK6M2520272", deezerId: 4252073711, spotifyId: "5WP6jIiTg7YSxL8Q3aVsc4" },
      { n: 2, title: "PLACE", duration: 161, isrc: "QZK6N2576504", deezerId: 4252073721, spotifyId: "7iJipynALX7mcTxeXlnQiG" },
      { n: 3, title: "REVOLT", duration: 143, isrc: "QZK6N2576505", deezerId: 4252073731, spotifyId: "0FyMS73em11LoS8jSp4sjv", features: ["Lil Switch"] },
      { n: 4, title: "CITY CLEAR", duration: 135, isrc: "QZK6N2576506", deezerId: 4252073741, spotifyId: "1SrdbRW1GjXNMgjIP65kAj" },
      { n: 5, title: "ARMORED INTERLUDE", duration: 104, isrc: "QZK6N2576507", deezerId: 4252073751, spotifyId: "6jl771YhlW81tdFHHzLq8t" },
      { n: 6, title: "GOTTA KNOW", duration: 138, isrc: "QZK6M2520273", deezerId: 4252073761, spotifyId: "6A7vgkx3TgoJs46R8UjQQQ", features: ["Tnsisaiah"] },
      { n: 7, title: "SUBURBAN DEMON", duration: 172, isrc: "QZK6N2576509", deezerId: 4252073771, spotifyId: "0HvJoleYcN7ebDBxoIi43R", features: ["Tnsisaiah"] },
      {
        n: 8,
        title: "CORRUPT_FILE",
        duration: 123,
        isrc: "QZK6M2520274",
        deezerId: 4252073781,
        spotifyId: "3PFkp1jjNV5ksTXEMrSDN2",
        credits: [{ role: "Producer", name: "Tnsisaiah", source: "official lyric video title" }],
      },
    ],
    credits: [
      mainCredit,
      { role: "Featuring", name: "Lil Switch (REVOLT)", source: "Spotify credits" },
      { role: "Featuring", name: "Tnsisaiah (GOTTA KNOW, SUBURBAN DEMON)", source: "Spotify credits" },
      { role: "Producer", name: "Tnsisaiah (CORRUPT_FILE)", source: "official lyric video title" },
      ...pendingCredits,
    ],
    videos: ["ZnaMhSX_FRA", "ULTDSmj42GA", "83L4zZ3hovk", "1oK6OsT3Cgs", "SkHkYtKDMj4", "yRLKtm1fUjw", "-c3voOLmcLU", "zOcJD15s-7g", "WKf9yINsmU8", "3PvCkAmOjDQ"],
  },
  {
    slug: "armore-files-v2",
    title: "ARMORE FILES (V2)",
    type: "album",
    date: "2025-10-31",
    cover: "/media/covers/armore-files-v2.jpg",
    accent: "#2C54B0",
    fileName: "ARMORE_FILES_V2",
    upc: "199750155310",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RESTORED",
    summary: "The second volume, with RESTORED_FILE at its center.",
    links: {
      spotify: spotifyAlbum("2AUvRggp6a66TCWFf401rk"),
      apple: "https://music.apple.com/us/album/armore-files-v2/6807377015",
      audiomack: audiomack("album/armore-files-v2"),
      deezer: deezerAlbum(1067340651),
      unitedmasters: masterlink("armore-files-v2"),
    },
    tracks: [
      { n: 1, title: "AFV2", duration: 186, isrc: "QT6ED2512072", deezerId: 4256795881, spotifyId: "4uMYt4omiGnjOaDB3SHGtT" },
      { n: 2, title: "3 AM IN DALLAS", duration: 191, isrc: "QT6ED2512073", deezerId: 4256795891, spotifyId: "0601rM1Jtd9fdA3uuQVsfm" },
      { n: 3, title: "UFO", duration: 206, isrc: "QT6ED2512074", deezerId: 4256795911, spotifyId: "690bvqe5vTxbfSpLX4VHcn", features: ["Aytad"] },
      { n: 4, title: "PLACEV2", duration: 162, isrc: "QT6ED2512075", deezerId: 4256795941, spotifyId: "4AdWS3TzjOgbb5uyHEfesz" },
      { n: 5, title: "RESTORED_FILE", duration: 196, isrc: "QT6ED2512076", deezerId: 4256795951, spotifyId: "1pyMkkoKdjDXVSlWHxvZ4g" },
      { n: 6, title: "ARMORED ENTERPRISE", duration: 190, isrc: "QT6ED2512077", deezerId: 4256795961, spotifyId: "5oBwPRKz5s0Y35S1yblMR0" },
      { n: 7, title: "MANIAC", duration: 182, isrc: "QT6ED2512078", deezerId: 4256795971, spotifyId: "6aIkfJvMNFh3IydYVOL5GU" },
      { n: 8, title: "PROMSIE", duration: 192, isrc: "QT6ED2512079", deezerId: 4256795981, spotifyId: "2LQdnI95uP3rMsJG1o3aVB", features: ["Dolla Tez"] },
    ],
    credits: [
      mainCredit,
      { role: "Featuring", name: "Aytad (UFO)", source: "Spotify credits" },
      { role: "Featuring", name: "Dolla Tez (PROMSIE)", source: "Spotify credits" },
      ...pendingCredits,
    ],
  },
  {
    slug: "afv2-no-intro",
    title: "AFV2 (NO INTRO)",
    type: "single",
    date: "2025-11-07",
    cover: "/media/covers/afv2-no-intro.jpg",
    accent: "#916E78",
    fileName: "AFV2_NO_INTRO.wav",
    upc: "199956379244",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "A standalone cut of AFV2, released one week after ARMORE FILES (V2).",
    links: {
      spotify: spotifyAlbum("0W8cFOxCpZAJQY2WXxE4jf"),
      apple: "https://music.apple.com/us/album/afv2-no-intro-single/6807376879",
      audiomack: audiomack("song/afv2-no-intro"),
      deezer: deezerAlbum(1067341361),
      unitedmasters: masterlink("afv2-no-intro"),
    },
    tracks: [
      { n: 1, title: "AFV2 (NO INTRO)", duration: 154, isrc: "QT6EG2519132", deezerId: 4256797811, spotifyId: "7k5g0GGXx1uSUo9HyQrwoP" },
    ],
    credits: [mainCredit, ...pendingCredits],
  },
  {
    slug: "override",
    title: "OVERRIDE",
    type: "single",
    date: "2026-06-27",
    cover: "/media/covers/override.jpg",
    accent: "#A03625",
    fileName: "OVERRIDE.wav",
    upc: "882614430998",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "The first 2026 single, with an official visualizer.",
    links: {
      spotify: spotifyAlbum("4GcLHdEd99ARahrGWwaXKH"),
      apple: "https://music.apple.com/us/album/override-single/6807518156",
      audiomack: audiomack("song/override"),
      deezer: deezerAlbum(1067463311),
      unitedmasters: masterlink("override-5"),
    },
    tracks: [
      { n: 1, title: "OVERRIDE", duration: 114, isrc: "QT6EE2602226", deezerId: 4257123811, spotifyId: "0MOZNEjMMKIokmhZ0MD4P1" },
    ],
    credits: [mainCredit, ...pendingCredits],
    videos: ["tNDubrnWLtw"],
  },
  {
    slug: "nocturnal",
    title: "NOCTURNAL",
    type: "single",
    date: "2026-07-29",
    cover: "/media/covers/nocturnal.jpg",
    accent: "#D545C1",
    fileName: "NOCTURNAL.wav",
    upc: "888193369919",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "A July 2026 single, with an official visualizer.",
    links: {
      spotify: spotifyAlbum("4HFJ2yRbZ74fdbICCiNfRT"),
      apple: "https://music.apple.com/us/album/nocturnal-single/6807518486",
      audiomack: audiomack("song/nocturnal"),
      deezer: deezerAlbum(1067458801),
      unitedmasters: masterlink("nocturnal-49"),
    },
    tracks: [
      { n: 1, title: "NOCTURNAL", duration: 150, isrc: "QT6FN2601773", deezerId: 4257112821, spotifyId: "2MWW9UZb1zRzPkMIyK1gsh" },
    ],
    credits: [mainCredit, ...pendingCredits],
    videos: ["fZkgYSt-pAU"],
  },
  {
    slug: "the-storm",
    title: "THE STORM",
    type: "single",
    date: "2026-08-23",
    cover: "/media/covers/the-storm.jpg",
    accent: "#8E4BA5",
    fileName: "THE_STORM.wav",
    upc: "701546005121",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "An August 2026 single, with a video on the official channel.",
    links: {
      spotify: spotifyAlbum("1GHOWWVWnNqCHzGzHr5Z3s"),
      apple: "https://music.apple.com/album/6807518285",
      audiomack: audiomack("song/the-storm"),
      deezer: deezerAlbum(1067460571),
      unitedmasters: masterlink("the-storm-35"),
    },
    tracks: [
      { n: 1, title: "THE STORM", duration: 156, isrc: "QT6HR2655874", deezerId: 4257117481, spotifyId: "2oaohrgpOIKny4SyRGAkgi" },
    ],
    credits: [mainCredit, ...pendingCredits],
    videos: ["XC4xewu9cOg"],
  },
  {
    slug: "by-myself",
    title: "BY MYSELF",
    type: "single",
    date: "2026-09-25",
    cover: "/media/covers/by-myself.jpg",
    accent: "#D75EBE",
    fileName: "BY_MYSELF.wav",
    upc: "888193596803",
    label: LABEL,
    distributor: DISTRIBUTOR,
    integrity: "RECOVERED",
    summary: "The latest single, released September 2026.",
    links: {
      spotify: spotifyAlbum("13HAFmPzSTeYedR4ZoC2iM"),
      apple: "https://music.apple.com/us/album/by-myself-single/6812234476",
      audiomack: audiomack("song/by-myself"),
      deezer: deezerAlbum(1078833782),
      unitedmasters: masterlink("by-myself-203"),
    },
    tracks: [
      { n: 1, title: "BY MYSELF", duration: 117, isrc: "QZNMY2609051", deezerId: 4286332372, spotifyId: "6gAxvfltRz6TXqCsvGaNNp" },
    ],
    credits: [mainCredit, ...pendingCredits],
  },
];
