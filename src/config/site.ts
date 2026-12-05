// Single place to edit launch details. Fill in the blanks before go-live
// (see README "Before you launch").
export const site = {
  name: "Saarathi",
  tagline: "Your Trusted Hand in Nepal",
  campaignLine: "Don't ask a favour. Ask Saarathi.",
  campaignLineNepali: "साथीलाई होइन, सारथीलाई।",

  // E.164 format, digits only (no +, spaces or dashes), used to build wa.me links.
  whatsappNumber: "9779860559045",
  email: "asksaarathi@gmail.com",
  responseTime: "within 4 hours", // shown after a form submit; BRD open question #3

  // Nepal is UTC+5:45. Shown so customers abroad know when to expect a reply.
  replyHours: "We reply 8am–9pm Nepal time (NPT)",

  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },

  // Empty = hidden on the Trust section. Fill in once registered (BRD open question #7).
  registrationNo: "",
  pan: "",

  cargoDay: {
    country: "Japan",
    cutoffDate: "20 December 2026",
    shipDate: "28 December 2026",
  },

  turnstileSiteKey: "1x00000000000000000000AA", // Cloudflare's always-pass test key; replace in production

  countries: [
    "Japan",
    "Australia",
    "UK",
    "USA",
    "Canada",
    "UAE",
    "Qatar",
    "Saudi Arabia",
    "Malaysia",
    "South Korea",
    "Other",
  ],
} as const;

/** wa.me link with a service-specific prefilled message (FR-8). Routed through /go/wa so the click gets logged. */
export function waLink(serviceLabel?: string) {
  const text = serviceLabel
    ? `Hi Saarathi, I need help with ${serviceLabel}`
    : "Hi Saarathi, I need help with";
  const params = new URLSearchParams({ text });
  if (serviceLabel) params.set("s", serviceLabel);
  return `/go/wa?${params.toString()}`;
}
