import type { Photo } from "./types";
import { artist } from "./artist";

/**
 * PHOTOGRAPHY.
 *
 * `src: null` + `placeholder: true` marks a slot waiting for a real file. Drop the image in
 * public/media/photos/, set `src`, the real dimensions and the photographer credit, and remove
 * `placeholder`. Placeholders only appear in development.
 */

export const pressPhotos: Photo[] = [
  {
    src: artist.photo.src,
    alt: artist.photo.alt,
    caption: "Artist profile photo",
    credit: null,
    width: artist.photo.width,
    height: artist.photo.height,
    downloadable: true,
  },
  {
    src: null,
    alt: "High-resolution press portrait (pending)",
    caption: "Press portrait · high resolution",
    credit: null,
    width: 3000,
    height: 4000,
    downloadable: true,
    placeholder: true,
  },
  {
    src: null,
    alt: "High-resolution landscape press photo (pending)",
    caption: "Press photo · landscape",
    credit: null,
    width: 4000,
    height: 2667,
    downloadable: true,
    placeholder: true,
  },
];

export const promoPhotos: Photo[] = [
  { src: null, alt: "Promotional photograph (pending)", caption: "Campaign photography", credit: null, width: 1600, height: 2000, placeholder: true },
  { src: null, alt: "Promotional photograph (pending)", caption: "Campaign photography", credit: null, width: 2000, height: 1333, placeholder: true },
];

export const behindTheScenes: Photo[] = [
  { src: null, alt: "Behind-the-scenes still (pending)", caption: "Studio session", credit: null, width: 1600, height: 1000, placeholder: true },
  { src: null, alt: "Behind-the-scenes still (pending)", caption: "Video shoot", credit: null, width: 1000, height: 1250, placeholder: true },
];
