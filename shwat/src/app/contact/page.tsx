import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { GlitchText } from "@/components/fx/GlitchText";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { artist, contacts, socials } from "@/data/artist";
import { contactFormMode } from "@/lib/contact-config";
import { SHOW_PLACEHOLDERS, liveContacts, liveSocials } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact",
  description: `Booking, collaborations, business and press inquiries for ${artist.name}, plus official streaming and social channels.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const channels = SHOW_PLACEHOLDERS ? contacts : liveContacts;
  const pendingSocials = SHOW_PLACEHOLDERS ? socials.filter((s) => !s.url) : [];
  const formMode = contactFormMode;

  return (
    <div className="pt-[calc(var(--nav-h)+2.5rem)]">
      <div className="shell">
        <SectionLabel index="06" path="/CONTACT">
          <span>{`${artist.locationShort} // OPEN CHANNEL`}</span>
        </SectionLabel>
        <h1 className="mt-8 font-display text-[clamp(2.75rem,12.4vw,15rem)]">
          <GlitchText burst>TRANSMIT</GlitchText>
        </h1>
      </div>

      <div className="shell mt-14 grid gap-x-6 gap-y-16 md:grid-cols-12">
        <div className={formMode === "off" ? "md:col-span-12" : "md:col-span-5"}>
          {channels.length ? (
            <section aria-labelledby="h-channels">
              <h2 id="h-channels" className="mono-label mb-4 text-bone">
                DIRECT LINES
              </h2>
              <ul className="border-t border-line">
                {channels.map((c) => (
                  <li key={c.id} className={c.email ? "border-b border-line py-4" : "dev-placeholder mb-2 p-4"}>
                    <p className="font-wide text-2xl font-black uppercase tracking-tight">{c.label}</p>
                    <p className="mt-1 text-sm text-chrome">{c.description}</p>
                    {c.email ? (
                      <a href={`mailto:${c.email}`} className="mt-2 inline-block link-line text-bone">
                        {c.email}
                      </a>
                    ) : (
                      <p className="mono-label mt-2 text-signal">DEV PLACEHOLDER · EMAIL NOT VERIFIED · HIDDEN IN PRODUCTION</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="h-socials" className={channels.length ? "mt-14" : ""}>
            <h2 id="h-socials" className="mono-label mb-4 text-bone">
              OFFICIAL CHANNELS
            </h2>
            <ul className="border-t border-line">
              {liveSocials.map((s) => (
                <li key={s.id} className="border-b border-line">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex items-baseline justify-between gap-4 py-3.5">
                    <span className="font-wide text-xl font-black uppercase tracking-tight group-hover:text-signal">{s.label}</span>
                    <span className="mono-label truncate">{s.handle} ↗</span>
                  </a>
                </li>
              ))}
              {pendingSocials.map((s) => (
                <li key={s.id} className="dev-placeholder mt-2 flex items-baseline justify-between gap-4 p-3">
                  <span className="font-wide text-xl font-black uppercase tracking-tight">{s.label}</span>
                  <span className="mono-label text-signal">DEV PLACEHOLDER · HANDLE NOT VERIFIED</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {formMode !== "off" ? (
          <section aria-labelledby="h-form" className="md:col-span-6 md:col-start-7">
            <h2 id="h-form" className="mono-label mb-6 text-bone">
              SEND A MESSAGE
            </h2>
            <ContactForm mode={formMode} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
