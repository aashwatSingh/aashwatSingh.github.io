import type { MetadataRoute } from "next";
import { releasesNewestFirst } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = releasesNewestFirst[0].date;
  const pages = ["", "/music", "/visuals", "/about", "/press", "/contact"].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: latest,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.8,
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
