import type { MetadataRoute } from "next";
import { artist } from "@/data/artist";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${artist.name} — Official Site`,
    short_name: artist.shortName,
    description: artist.oneLiner,
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
