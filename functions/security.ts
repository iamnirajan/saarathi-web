// Small helpers shared by the Pages Functions. No route handlers here, so this file is not a route.

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Salted IP hash. Set the IP_SALT secret in production; without it the hash can be reversed by brute force. */
export const hashIp = (ip: string, salt?: string) => sha256Hex(`${salt || "saarathi-dev-salt"}:${ip}`);

/**
 * True when the browser says the request came from this same site. Sec-Fetch-Site is set by the browser and
 * cannot be forged by a web page; Origin/Referer are the fallback for older browsers.
 */
export function sameOrigin(request: Request): boolean {
  if (request.headers.get("Sec-Fetch-Site") === "same-origin") return true;
  const host = new URL(request.url).host;
  const source = request.headers.get("Origin") || request.headers.get("Referer");
  if (!source) return false;
  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

export const isLocalhost = (request: Request) => ["localhost", "127.0.0.1"].includes(new URL(request.url).hostname);

/** Headers for dynamic responses. Static files get theirs from public/_headers. */
export function withHeaders(res: Response, extra: Record<string, string> = {}): Response {
  const out = new Response(res.body, res); // copies, so redirect responses (immutable headers) work too
  const base: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    // "no-referrer" would make browsers send "Origin: null" on form posts and break the admin origin check.
    "Referrer-Policy": "same-origin",
    "Cache-Control": "no-store",
    ...extra,
  };
  for (const [k, v] of Object.entries(base)) out.headers.set(k, v);
  return out;
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
