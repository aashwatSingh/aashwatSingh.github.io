/** 148 -> "2:28" */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 148 -> "02:28", for the file-system UI. */
export function formatDurationPadded(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** 148 -> "PT2M28S" (ISO 8601, for structured data). */
export function isoDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return `PT${m ? `${m}M` : ""}${s % 60}S`;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2025-10-31" -> "2025.10.31" (timezone-free, so server and client agree). */
export function formatDateDots(iso: string): string {
  return iso.replaceAll("-", ".");
}

/** "2025-10-31" -> "31 OCT 2025" */
export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}

/** "2025-10-31" -> "October 31, 2025" */
export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS_LONG[m - 1]} ${d}, ${y}`;
}

/** Deterministic pseudo address for a release, derived from its UPC (for the archive UI). */
export function fileAddress(upc: string): string {
  const n = Number(BigInt(upc) % BigInt(0xffffff));
  return `0x${n.toString(16).toUpperCase().padStart(6, "0")}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Length of the longest word, used to size display titles so one word never overflows its column. */
export function longestWord(text: string): number {
  return Math.max(4, ...text.split(/\s+/).map((w) => w.length));
}
