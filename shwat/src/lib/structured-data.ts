import { artist } from "@/data/artist";
import { releases } from "@/data/releases";
import type { Release } from "@/data/types";
import { liveSocials } from "./content";
import { isoDuration } from "./format";
import { SITE_URL } from "./site";

const ARTIST_ID = `${SITE_URL}/#artist`;

const artistRef = { "@type": "MusicGroup", "@id": ARTIST_ID, name: artist.name };

/** MusicGroup for the whole site. `sameAs` lists verified profiles only. */
export function musicGroupJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MusicGroup",
    "@id": ARTIST_ID,
    name: artist.name,
    url: SITE_URL,
    image: `${SITE_URL}${artist.photo.src}`,
    description: artist.oneLiner,
    genre: [...artist.genres],
    foundingLocation: {
      "@type": "Place",
      name: artist.location,
      address: { "@type": "PostalAddress", addressRegion: "TX", addressCountry: artist.country },
    },
    sameAs: liveSocials.map((s) => s.url),
    album: releases.map((r) => ({
      "@type": "MusicAlbum",
      name: r.title,
      url: `${SITE_URL}/music/${r.slug}`,
      datePublished: r.date,
    })),
  };
}

export function releaseJsonLd(release: Release) {
  const sameAs = Object.values(release.links).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "MusicAlbum",
    "@id": `${SITE_URL}/music/${release.slug}#release`,
    name: release.title,
    url: `${SITE_URL}/music/${release.slug}`,
    image: `${SITE_URL}${release.cover}`,
    datePublished: release.date,
    byArtist: artistRef,
    albumReleaseType: release.type === "single" ? "https://schema.org/SingleRelease" : "https://schema.org/AlbumRelease",
    albumProductionType: "https://schema.org/StudioAlbum",
    numTracks: release.tracks.length,
    recordLabel: { "@type": "Organization", name: release.label },
    sameAs,
    track: release.tracks.map((t) => ({
      "@type": "MusicRecording",
      position: t.n,
      name: t.title,
      duration: isoDuration(t.duration),
      isrcCode: t.isrc,
      byArtist: artistRef,
      ...(t.spotifyId ? { url: `https://open.spotify.com/track/${t.spotifyId}` } : {}),
    })),
  };
}
