import type { MetadataRoute } from "next";
import { UPCOMING_HREF } from "@/data/upcoming";
import { releasesNewestFirst } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = releasesNewestFirst[0].date;
  const pages = ["", UPCOMING_HREF, "/music", "/visuals", "/about", "/press", "/contact"].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: latest,
    changeFrequency: path === UPCOMING_HREF ? ("weekly" as const) : ("monthly" as const),
    priority: path === "" ? 1 : path === UPCOMING_HREF ? 0.9 : 0.8,
  }));
  const releases = releasesNewestFirst.map((r) => ({
    url: `${SITE_URL}/music/${r.slug}`,
    lastModified: r.date,
    changeFrequency: "yearly" as const,
    priority: 0.7,
    images: [`${SITE_URL}${r.cover}`],
  }));
  return [...pages, ...releases];
}
