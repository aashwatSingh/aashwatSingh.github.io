import "server-only";

/** Contact form delivery (Resend). See README: RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL. */
export const contactConfigured = Boolean(
  process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL && process.env.CONTACT_FROM_EMAIL,
);

/** In production the form only appears once delivery is configured; in development it runs in mock mode. */
export const contactFormMode: "live" | "mock" | "off" = contactConfigured
  ? "live"
  : process.env.NODE_ENV !== "production"
    ? "mock"
    : "off";
