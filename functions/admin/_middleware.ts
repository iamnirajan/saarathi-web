/// <reference types="@cloudflare/workers-types" />
import { sameOrigin, timingSafeEqual, withHeaders } from "../security";

// Cookie-based session for /admin/*. The cookie is "<expiry>.<epoch>.<signature>". It is only valid while
// <epoch> matches admin_auth.session_epoch, so logging out or changing the password (which bump the epoch)
// kills every existing session. Login (POST /admin/login) skips the session check; everything else is
// checked here and the result handed to the page via context.data.
interface Env {
  DB: D1Database;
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

async function hasValidSession(request: Request, env: Env & { SESSION_SECRET: string }): Promise<boolean> {
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;

  const [expiryStr, epochStr, sig] = decodeURIComponent(match[1]).split(".");
  if (!expiryStr || !epochStr || !sig) return false;

  const expiry = Number(expiryStr);
  if (!Number.isFinite(expiry) || Date.now() > expiry) return false;

  const expected = await hmacHex(env.SESSION_SECRET, `${expiryStr}.${epochStr}`);
  if (!timingSafeEqual(expected, sig)) return false;

  const row = await env.DB.prepare("SELECT session_epoch FROM admin_auth WHERE id = 1").first<{
    session_epoch: number;
  }>();
  return row !== null && String(row.session_epoch) === epochStr;
}

export const onRequest: PagesFunction<Env> = async ({ request, env, next, data }) => {
  // Every state-changing request must come from this site (blocks cross-site form posts).
  if (request.method !== "GET" && request.method !== "HEAD" && !sameOrigin(request)) {
    return withHeaders(new Response("Forbidden", { status: 403 }));
  }

  if (!env.SESSION_SECRET) {
    return withHeaders(
      new Response("Admin not configured: set the ADMIN_EMAIL, PASSWORD_PEPPER and SESSION_SECRET secrets.", {
        status: 503,
      }),
    );
  }

  // The nonce lets the one small inline script on the admin page run while everything else inline stays blocked.
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const d = data as { authed?: boolean; nonce?: string };
  d.nonce = nonce;
  d.authed = await hasValidSession(request, env as Env & { SESSION_SECRET: string });

  const res = await next();
  return withHeaders(res, {
    "X-Robots-Tag": "noindex, nofollow",
    "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  });
};

export { COOKIE_NAME, hmacHex, timingSafeEqual };
