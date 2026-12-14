"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { inquiryLabels, inquiryTypes, validateContact, type ContactErrors, type ContactInput } from "@/lib/contact-schema";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

const FIELDS: (keyof ContactInput)[] = ["name", "email", "type", "organization", "message"];

function Field({
  id,
  label,
  error,
  optional,
  children,
  hint,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mono-label flex justify-between">
        <span className="text-bone">{label}</span>
        {optional ? <span>OPTIONAL</span> : null}
      </label>
      <div className="mt-2">{children}</div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="mono-label mt-1.5">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mono-label mt-1.5 text-signal">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inputClass = (invalid: boolean) =>
  clsx(
    "w-full border bg-obsidian/60 px-3.5 py-3 text-[1rem] text-bone placeholder:text-ash outline-none transition-colors focus:border-bone",
    invalid ? "border-signal" : "border-line-strong",
  );

export function ContactForm({ mode, defaultType = "booking" }: { mode: "live" | "mock"; defaultType?: ContactInput["type"] }) {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [length, setLength] = useState(0);

  const read = (): Record<string, string> => {
    const data = new FormData(form.current!);
    return Object.fromEntries(Array.from(data.entries()).map(([k, v]) => [k, String(v)]));
  };

  const focusFirst = (errs: ContactErrors) => {
    const first = FIELDS.find((f) => errs[f]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const name = e.target.name as keyof ContactInput;
    if (!errors[name]) return; // only re-validate fields already flagged
    const result = validateContact(read());
    setErrors((prev) => ({ ...prev, [name]: result.ok ? undefined : result.errors[name] }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = read();
    const result = validateContact(raw);
    if (!result.ok) {
      setErrors(result.errors);
      setStatus({ kind: "error", message: `Check ${Object.keys(result.errors).length === 1 ? "the highlighted field" : "the highlighted fields"}.` });
      focusFirst(result.errors);
      return;
    }
    setErrors({});
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(raw),
      });
      const body = (await res.json().catch(() => ({}))) as { errors?: ContactErrors; error?: string };
      if (res.ok) {
        setStatus({ kind: "sent" });
        form.current?.reset();
        setLength(0);
        return;
      }
      if (res.status === 400 && body.errors) {
        setErrors(body.errors);
        focusFirst(body.errors);
        setStatus({ kind: "error", message: "Check the highlighted fields." });
      } else if (res.status === 429) {
        setStatus({ kind: "error", message: "Too many messages from this connection. Try again in a few minutes." });
      } else {
        setStatus({ kind: "error", message: body.error ?? "The message could not be sent. Try again later." });
      }
    } catch {
      setStatus({ kind: "error", message: "Network error. Check your connection and try again." });
    }
  };

  if (status.kind === "sent") {
    return (
      <div className="border border-line-strong p-8" role="status" aria-live="polite">
        <p className="mono-label text-signal">TRANSMISSION RECEIVED</p>
        <p className="mt-4 font-display text-[clamp(2rem,4vw,3.5rem)]">MESSAGE SENT</p>
        <p className="mt-4 text-chrome">
          {mode === "mock" ? "Development mode: the message was validated and logged on the server, not emailed." : "Thanks. Your message is with the team."}
        </p>
        <button type="button" className="btn-bracket mt-8" onClick={() => setStatus({ kind: "idle" })}>
          SEND ANOTHER
        </button>
      </div>
    );
  }

  const describedBy = (id: keyof ContactInput, hint?: boolean) =>
    errors[id] ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="space-y-7" aria-describedby="form-status">
      {mode === "mock" ? (
        <p className="dev-placeholder mono-label px-3 py-2 text-signal">
          DEV MODE · MESSAGES ARE LOGGED, NOT SENT. SET RESEND_API_KEY, CONTACT_TO_EMAIL AND CONTACT_FROM_EMAIL TO DELIVER.
        </p>
      ) : null}
      <div className="grid gap-7 sm:grid-cols-2">
        <Field id="name" label="NAME" error={errors.name}>
          <input id="name" name="name" autoComplete="name" required maxLength={100} onBlur={onBlur} aria-invalid={Boolean(errors.name)} aria-describedby={describedBy("name")} className={inputClass(Boolean(errors.name))} />
        </Field>
        <Field id="email" label="EMAIL" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} onBlur={onBlur} aria-invalid={Boolean(errors.email)} aria-describedby={describedBy("email")} className={inputClass(Boolean(errors.email))} />
        </Field>
      </div>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field id="type" label="INQUIRY" error={errors.type}>
          <select id="type" name="type" defaultValue={defaultType} onBlur={onBlur} aria-invalid={Boolean(errors.type)} aria-describedby={describedBy("type")} className={clsx(inputClass(Boolean(errors.type)), "appearance-none")}>
            {inquiryTypes.map((t) => (
              <option key={t} value={t} className="bg-obsidian">
                {inquiryLabels[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="organization" label="ORGANIZATION / VENUE" optional error={errors.organization}>
          <input id="organization" name="organization" autoComplete="organization" maxLength={120} onBlur={onBlur} aria-invalid={Boolean(errors.organization)} aria-describedby={describedBy("organization")} className={inputClass(Boolean(errors.organization))} />
        </Field>
      </div>
      <Field id="message" label="MESSAGE" error={errors.message} hint={`${length} / 4000 · MINIMUM 20 CHARACTERS`}>
        <textarea
          id="message"
          name="message"
          rows={7}
          required
          maxLength={4000}
          onBlur={onBlur}
          onChange={(e) => setLength(e.target.value.length)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={describedBy("message", true)}
          className={clsx(inputClass(Boolean(errors.message)), "resize-y")}
        />
      </Field>
      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p id="form-status" role="status" aria-live="polite" className={clsx("mono-label", status.kind === "error" && "text-signal")}>
          {status.kind === "sending" ? "TRANSMITTING…" : status.kind === "error" ? status.message : "ALL FIELDS REQUIRED UNLESS MARKED"}
        </p>
        <button type="submit" className="btn-bracket" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? "SENDING" : "TRANSMIT"}
        </button>
      </div>
    </form>
  );
}
