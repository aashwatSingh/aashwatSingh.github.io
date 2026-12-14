import { describe, expect, it } from "vitest";
import { validateContact } from "@/lib/contact-schema";

const good = {
  name: "Jordan Reyes",
  email: "jordan@example.com",
  type: "booking",
  organization: "",
  message: "We would like to book a set at our venue in Deep Ellum this spring.",
  website: "",
};

describe("contact schema", () => {
  it("accepts a valid inquiry", () => {
    expect(validateContact(good).ok).toBe(true);
  });

  it("reports one message per invalid field", () => {
    const r = validateContact({ ...good, name: "J", email: "nope", type: "spam", message: "hi" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["email", "message", "name", "type"]);
      expect(r.errors.email).toMatch(/valid email/);
    }
  });

  it("rejects a filled honeypot", () => {
    expect(validateContact({ ...good, website: "http://spam" }).ok).toBe(false);
  });

  it("trims input", () => {
    const r = validateContact({ ...good, name: "  Jordan  " });
    expect(r.ok && r.data.name).toBe("Jordan");
  });
});
