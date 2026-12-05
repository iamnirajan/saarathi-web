// Shared between the client-side form script and the /api/enquiry function,
// so the two can never silently disagree. Plain JS (no build step) so it
// also runs directly under `node --test`.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SERVICES = [
  "errands",
  "pickup-drop",
  "pack-carry",
  "combine-ship",
  "shop-ship",
  "home-care",
  "other",
];

/**
 * @param {Record<string, any>} data
 * @returns {{errors: Record<string,string>}}
 */
export function validateEnquiry(data) {
  const errors = {};

  if (!data.name || !String(data.name).trim()) {
    errors.name = "Full name is required.";
  }

  if (!data.country || !String(data.country).trim()) {
    errors.country = "Please select your country.";
  }

  if (!data.whatsapp || !String(data.whatsapp).trim()) {
    errors.whatsapp = "WhatsApp number is required.";
  }

  if (data.email && !EMAIL_RE.test(String(data.email).trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!data.service || !SERVICES.includes(data.service)) {
    errors.service = "Please select a service.";
  }

  const details = data.details ? String(data.details).trim() : "";
  if (details.length < 20 || details.length > 1000) {
    errors.details = "Please write 20–1000 characters describing your request.";
  }

  if (data.preferredContact !== "whatsapp" && data.preferredContact !== "email") {
    errors.preferredContact = "Please choose how we should contact you.";
  }

  if (!data.consent) {
    errors.consent = "Please agree to be contacted about this request.";
  }

  return { errors };
}

export function isHoneypotFilled(data) {
  return Boolean(data.website && String(data.website).trim().length > 0);
}
