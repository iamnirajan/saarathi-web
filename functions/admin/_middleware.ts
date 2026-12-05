/// <reference types="@cloudflare/workers-types" />

// Cookie-based session for /admin/*. Login itself (POST /admin/login) and logging
// out (GET /admin/logout) bypass this check; everything else needs a valid
// signed session cookie, checked here and handed to the page via context.data.
interface Env {
  SESSION_SECRET?: string;
}

const COOKIE_NAME = "saarathi_admin";

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hasValidSession(request: Request, secret: string): Promise<boolean> {
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;

  const [expiryStr, sig] = decodeURIComponent(match[1]).split(".");
  if (!expiryStr || !sig) return false;

  const expiry = Number(expiryStr);
  if (!Number.isFinite(expiry) || Date.now() > expiry) return false;

  const expected = await hmacHex(secret, expiryStr);
  return timingSafeEqual(expected, sig);
}

export const onRequest: PagesFunction<Env> = async ({ request, env, next, data }) => {
  const url = new URL(request.url);
  if (url.pathname === "/admin/login" || url.pathname === "/admin/logout") {
    return next();
  }

  if (!env.SESSION_SECRET) {
    return new Response(
      "Admin not configured: set the ADMIN_EMAIL, ADMIN_PASSWORD and SESSION_SECRET secrets.",
      { status: 503 },
    );
  }

  (data as { authed?: boolean }).authed = await hasValidSession(request, env.SESSION_SECRET);
  return next();
};

export { COOKIE_NAME, hmacHex, timingSafeEqual };
