import { z } from "zod";

export const inquiryTypes = ["booking", "collaboration", "business", "press", "other"] as const;

export const inquiryLabels: Record<(typeof inquiryTypes)[number], string> = {
  booking: "Booking",
  collaboration: "Collaboration",
  business: "Business",
  press: "Press",
  other: "Other",
};

/** Shared by the form (client) and /api/contact (server). */
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100, "Keep the name under 100 characters."),
  email: z.string().trim().max(200, "That email is too long.").pipe(z.email("Enter a valid email address.")),
  type: z.enum(inquiryTypes, { error: "Choose what this is about." }),
  organization: z.string().trim().max(120, "Keep this under 120 characters.").optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more (at least 20 characters).")
    .max(4000, "Keep the message under 4,000 characters."),
  /** Honeypot: real people leave it empty. */
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

export function validateContact(data: unknown): { ok: true; data: ContactInput } | { ok: false; errors: ContactErrors } {
  const result = contactSchema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  const errors: ContactErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof ContactInput | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
