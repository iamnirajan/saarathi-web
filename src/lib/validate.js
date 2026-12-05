// Shared between the client-side form script and the /api/enquiry function,
// so the two can never silently disagree. Plain JS (no build step) so it
// also runs directly under `node --test`.
import { parsePhoneNumberFromString } from "libphonenumber-js/min";

const SERVICES = ["errands", "pickup-drop", "pack-carry", "combine-ship", "shop-ship", "home-care", "other"];

// Keep in sync with `countries` in src/config/site.ts.
const COUNTRIES = [
  "Japan", "Australia", "UK", "USA", "Canada", "UAE", "Qatar",
  "Saudi Arabia", "Malaysia", "South Korea", "Nepal", "Other",
];

// ponytail: static list of well-known throwaway inboxes. Swap for a maintained list or API if abuse shows up.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com", "10minutemail.com",
  "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com", "getnada.com", "dispostable.com",
  "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mintemail.com", "mohmal.com", "moakt.com",
  "emailondeck.com", "spamgourmet.com", "tempail.com", "burnermail.io", "discard.email", "mailnesia.com",
  "example.com", "example.org", "test.com",
]);

// RFC-practical: no spaces, one @, dotted domain, 2+ letter TLD, no leading/trailing/double dots.
const EMAIL_RE = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** True for the bare dial code the form prefills ("+81 "), which means "no number typed yet". */
const isBareDialCode = (s) => /^\+\d{1,4}\s*$/.test(s.trim());

const str = (v) => (typeof v === "string" ? v : "");

/** @returns {{ok: true, e164: string} | {ok: false}} */
export function checkPhone(raw) {
  const p = parsePhoneNumberFromString(str(raw).trim());
  if (!p || !p.isValid()) return { ok: false };
  const national = p.nationalNumber;
  // Reject obvious fakes: 9999999999, 1234567890, 9876543210.
  const fake = /^(\d)\1+$/.test(national) || (national.length >= 7 && ("01234567890".includes(national) || "09876543210".includes(national)));
  return fake ? { ok: false } : { ok: true, e164: p.number };
}

/** @returns {{ok: true, email: string, domain: string} | {ok: false, reason: "format" | "disposable"}} */
export function checkEmail(raw) {
  const email = str(raw).trim().toLowerCase();
  const [local, domain] = email.split("@");
  if (email.length > 254 || !local || local.length > 64 || !EMAIL_RE.test(email) || email.includes("..") || local.startsWith(".") || local.endsWith(".")) {
    return { ok: false, reason: "format" };
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return { ok: false, reason: "disposable" };
  return { ok: true, email, domain };
}

/**
 * @param {Record<string, any>} data
 * @returns {{errors: Record<string,string>, clean: Record<string, any>}}
 */
export function validateEnquiry(data) {
  const errors = {};
  data = data && typeof data === "object" ? data : {};

  // Names: letters, spaces and . ' - only. No digits, links or markup.
  const name = str(data.name).replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 80 || !NAME_RE.test(name)) {
    errors.name = "Please enter your full name (letters only).";
  }

  if (!COUNTRIES.includes(data.country)) {
    errors.country = "Please select your country.";
  }

  // At least one way to reach the customer. A bare dial code counts as "not filled in".
  const phoneRaw = str(data.whatsapp).trim();
  const emailRaw = str(data.email).trim();
  const hasPhone = phoneRaw !== "" && !isBareDialCode(phoneRaw);
  const hasEmail = emailRaw !== "";
  let whatsapp = "";
  let email = "";

  if (hasPhone) {
    const r = checkPhone(phoneRaw);
    if (r.ok) whatsapp = r.e164;
    else errors.whatsapp = "Enter a real phone number with country code, e.g. +81 90 1234 5678.";
  }
  if (hasEmail) {
    const r = checkEmail(emailRaw);
    if (r.ok) email = r.email;
    else errors.email = r.reason === "disposable"
      ? "Please use a permanent email address, not a temporary inbox."
      : "Enter a valid email address.";
  }
  if (!hasPhone && !hasEmail) {
    errors.contact = "Please add a WhatsApp number or an email so we can reach you.";
  }

  if (typeof data.service !== "string" || !SERVICES.includes(data.service)) {
    errors.service = "Please select a service.";
  }

  const details = str(data.details).replace(CONTROL_CHARS, "").trim();
  if (details.length < 10 || details.length > 1000) {
    errors.details = "Please tell us a little more (10–1000 characters).";
  } else if ((details.match(/https?:\/\/|www\./gi) || []).length > 2) {
    errors.details = "Please remove the extra links and describe what you need in words.";
  }

  const nepalLocation = str(data.nepalLocation).replace(CONTROL_CHARS, "").trim().slice(0, 100);

  if (data.consent !== true) {
    errors.consent = "Please agree to be contacted about this request.";
  }

  // The preferred channel is derived, not asked: WhatsApp when a number is given, otherwise email.
  const preferredContact = whatsapp ? "whatsapp" : "email";
  const utm = (v) => str(v).replace(/[^\w.\-]/g, "").slice(0, 64);

  return {
    errors,
    clean: {
      name, country: data.country, whatsapp, email, service: data.service, nepalLocation, details,
      preferredContact, consent: data.consent === true,
      utm: { source: utm(data.utm?.source), campaign: utm(data.utm?.campaign) },
    },
  };
}

export function isHoneypotFilled(data) {
  return Boolean(data && data.website && String(data.website).trim().length > 0);
}
