import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { liveContacts, liveSocials, releasesNewestFirst } from "@/lib/content";
import { nav } from "@/lib/site";
import { artist } from "@/data/artist";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import { BootToggle } from "./BootToggle";
import { TerminalButton } from "./TerminalButton";

const firstYear = releasesNewestFirst.at(-1)!.date.slice(0, 4);
const lastYear = releasesNewestFirst[0].date.slice(0, 4);

export function Footer() {
  return (
    <footer className="no-print relative mt-32 border-t border-line pb-[calc(var(--dock-h)+1.5rem)]">
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-12">
        <div className="col-span-2 md:col-span-4">
          <Link href={UPCOMING_HREF} className="mono-label mb-4 flex items-center gap-2 text-signal hover:text-bone">
            <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
            {`NEXT FILE: ${upcoming.fileName}/ // ENCRYPTED`}
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-chrome">{artist.oneLiner}</p>
        </div>
        <nav aria-label="Footer" className="md:col-span-2 md:col-start-6">
          <p className="mono-label mb-4">INDEX</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/" className="link-line text-bone">
                Home
              </Link>
            </li>
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="link-line text-bone">
                  {"incoming" in n ? n.label : n.label.charAt(0) + n.label.slice(1).toLowerCase()}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-2">
          <p className="mono-label mb-4">LISTEN / WATCH</p>
          <ul className="space-y-2 text-sm">
            {liveSocials.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-line text-bone">
                  {s.label} <span className="text-ash">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-2 md:col-span-3">
          <p className="mono-label mb-4">SYSTEM</p>
          <ul className="space-y-3">
            <li>
              <BootToggle />
            </li>
            <li className="mono-label flex items-center gap-3">
              <TerminalButton /> PRESS ` FOR TERMINAL
            </li>
            {liveContacts.length ? (
              liveContacts.map((c) => (
                <li key={c.id} className="text-sm">
                  <span className="mono-label mr-2">{c.label}</span>
                  <a href={`mailto:${c.email}`} className="link-line text-bone">
                    {c.email}
                  </a>
                </li>
              ))
            ) : (
              <li>
                <Link href="/contact" className="link-line text-sm text-bone">
                  Contact &amp; booking
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="shell" aria-hidden="true">
        <Wordmark variant="stacked" fill="chrome" glitch="hover" title={null} className="w-full opacity-90" />
      </div>
      <div className="shell mono-label flex flex-col justify-between gap-2 py-6 sm:flex-row">
        <p>
          © {firstYear}–{lastYear} {artist.name} · Independent · Distributed by UnitedMasters
        </p>
        <p>{`${artist.locationShort} // ${releasesNewestFirst.length} FILES RECOVERED · 1 INCOMING`}</p>
      </div>
    </footer>
  );
}
