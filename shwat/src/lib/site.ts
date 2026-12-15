/** Absolute site url for metadata, sitemap and structured data. */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

export const nav = [
  { href: "/808-watt", label: "808 WATT", index: "01", incoming: true },
  { href: "/music", label: "ARCHIVE", index: "02" },
  { href: "/visuals", label: "VISUALS", index: "03" },
  { href: "/about", label: "PROFILE", index: "04" },
  { href: "/press", label: "PRESS", index: "05" },
  { href: "/contact", label: "CONTACT", index: "06" },
] as const;
