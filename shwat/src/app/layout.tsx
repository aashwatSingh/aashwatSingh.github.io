import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { SvgDefs } from "@/components/brand/Wordmark";
import { AudioEngine } from "@/components/player/AudioEngine";
import { PlayerDock } from "@/components/player/PlayerDock";
import { JsonLd } from "@/components/seo/JsonLd";
import { BootSequence } from "@/components/shell/BootSequence";
import { Footer } from "@/components/shell/Footer";
import { Nav } from "@/components/shell/Nav";
import { Providers } from "@/components/shell/Providers";
import { RouteGlitch } from "@/components/shell/RouteGlitch";
import { SmoothScroll } from "@/components/shell/SmoothScroll";
import { Reticle } from "@/components/fx/Reticle";
import { OverrideController } from "@/components/terminal/OverrideController";
import { Terminal } from "@/components/terminal/Terminal";
import { VideoViewer } from "@/components/visuals/VideoViewer";
import { artist } from "@/data/artist";
import { SITE_URL } from "@/lib/site";
import { musicGroupJsonLd } from "@/lib/structured-data";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const description = `${artist.oneLiner} Next album: 808 WATT, incoming. Discography, previews, visuals, press kit and contact.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${artist.name} — Official Site`, template: `%s — ${artist.name}` },
  description,
  applicationName: artist.name,
  keywords: [artist.name, "ZPYTFXRE", "SHWAT", "808 WATT", "Dallas hip-hop", "DFW rap", "underground rap", "ARMORE FILES", "THE STORM", "BY MYSELF"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: artist.name,
    locale: "en_US",
    url: "/",
    title: `${artist.name} — Official Site`,
    description,
  },
  twitter: { card: "summary_large_image", title: `${artist.name} — Official Site`, description },
  formatDetection: { telephone: false, email: false, address: false },
  category: "music",
};

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
};

/**
 * Runs before first paint. Shows the boot sequence on the first visit of a session to the home
 * page, unless it was turned off, the visitor prefers reduced motion, or the client is a crawler.
 */
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(location.pathname!=="/")return;if(localStorage.getItem("shwat:boot")==="off")return;if(sessionStorage.getItem("shwat:booted"))return;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;if(/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent))return;d.setAttribute("data-boot","")}catch(e){}})();`;

export default function RootLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${instrument.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-[100] bg-bone px-4 py-3 font-mono text-xs tracking-widest text-obsidian focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          SKIP TO CONTENT
        </a>
        <SvgDefs />
        <Providers>
          <Nav />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          {modal}
          <Footer />
          <PlayerDock />
          <Terminal />
          <OverrideController />
          <VideoViewer />
          <BootSequence />
          <RouteGlitch />
        </Providers>
        <AudioEngine />
        <SmoothScroll />
        <Reticle />
        <div className="fx-vignette" aria-hidden="true" />
        <div className="fx-scan" aria-hidden="true" />
        <div className="fx-grain" aria-hidden="true" />
        <JsonLd data={musicGroupJsonLd()} />
      </body>
    </html>
  );
}
