// Single place to edit launch details. Fill in the blanks before go-live
// (see README "Before you launch").
export const site = {
  name: "Saarathi",
  tagline: "Nepal is far. We're not.",
  campaignLine: "Don't ask a favour. Ask Saarathi.",
  campaignLineNepali: "साथीलाई होइन, सारथीलाई।",

  // E.164 format, digits only (no +, spaces or dashes), used to build wa.me links.
  whatsappNumber: "9779860559045",
  email: "asksaarathi@gmail.com",
  responseTime: "the same day", // shown after a form submit; BRD open question #3
  responseTimeNe: "त्यसै दिन",

  // Nepal is UTC+5:45. Founder works a day job, so promise the same day, not hours.
  replyHours: "We reply the same day, by 9pm Nepal time (NPT)",
  replyHoursNe: "हामी त्यसै दिन, नेपाल समय राति ९ बजेसम्म जवाफ दिन्छौं",

  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },

  // Empty = hidden on the Trust section. Fill in once registered (BRD open question #7).
  registrationNo: "",
  pan: "",

  // Leave cutoffDate empty to hide the cargo banner and the badge until a cargo partner is confirmed.
  cargoDay: {
    country: "Japan",
    cutoffDate: "", // e.g. "20 December 2026"
    shipDate: "", // e.g. "28 December 2026"
    hideAfter: "2026-12-21", // ISO date; the top banner hides itself from this day
  },

  // Trust section extras. Each one stays hidden until filled in.
  founder: {
    // Real person, name and photo shown with her consent (confirmed by the owner, December 2026).
    name: "Dhamila Devi Sharma",
    photo: "/founder.jpg",
  },
  jobsDone: 0, // shown as a stat once > 0
  // Real customer quotes only, with their permission. Example shape:
  // { quote: "Got my transcript in 3 days, with photos.", name: "Sita", place: "Tokyo" }
  testimonials: [] as { quote: string; name: string; place: string }[],

  turnstileSiteKey: "0x4AAAAAAGg8wQTNeLgCGKeP",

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
    "Nepal", // secondary audience: people elsewhere in Nepal needing Kathmandu tasks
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

export type Lang = "en" | "ne";
