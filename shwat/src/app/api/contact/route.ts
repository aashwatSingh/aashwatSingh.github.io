import { contactConfigured } from "@/lib/contact-config";
import { inquiryLabels, validateContact } from "@/lib/contact-schema";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
/** Best-effort, per-instance rate limit. Enough to blunt casual abuse on a small site. */
const hits = new Map<string, number[]>();

function limited(ip: string, now: number): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!contactConfigured && process.env.NODE_ENV === "production") {
    return json({ error: "The contact form is not available yet." }, 503);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  // Honeypot filled: pretend it worked, send nothing.
  if (raw && typeof raw === "object" && "website" in raw && String((raw as { website?: unknown }).website ?? "").length > 0) {
    return json({ ok: true });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (limited(ip, Date.now())) return json({ error: "Too many requests." }, 429);

  const result = validateContact(raw);
  if (!result.ok) return json({ errors: result.errors }, 400);
  const { name, email, type, organization, message } = result.data;

  const subject = `[${inquiryLabels[type]}] ${name}${organization ? ` — ${organization}` : ""}`;
  const text = [
    `Inquiry: ${inquiryLabels[type]}`,
    `Name: ${name}`,
    `Email: ${email}`,
    organization ? `Organization: ${organization}` : null,
    "",
    message,
    "",
    "— sent from the contact form",
  ]
    .filter((l) => l !== null)
    .join("\n");

  if (!contactConfigured) {
    console.info("[contact] mock delivery (development):", { subject, from: email, length: message.length });
    return json({ ok: true, mock: true });
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL,
      to: process.env.CONTACT_TO_EMAIL!.split(",").map((s) => s.trim()),
      reply_to: email,
      subject,
      text,
    }),
  });
  if (!res.ok) {
    console.error("[contact] delivery failed", res.status, await res.text().catch(() => ""));
    return json({ error: "The message could not be sent. Try again later." }, 502);
  }
  return json({ ok: true });
}
