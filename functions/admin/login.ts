/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME, hmacHex, timingSafeEqual } from "./_middleware";

interface Env {
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
    return new Response("Admin not configured.", { status: 503 });
  }

  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");

  const emailOk = timingSafeEqual(email, env.ADMIN_EMAIL.toLowerCase());
  const passwordOk = timingSafeEqual(password, env.ADMIN_PASSWORD);

  if (!emailOk || !passwordOk) {
    return Response.redirect(new URL("/admin?error=1", request.url).toString(), 302);
  }

  const expiry = Date.now() + SESSION_LIFETIME_MS;
  const sig = await hmacHex(env.SESSION_SECRET, String(expiry));
  const cookieValue = encodeURIComponent(`${expiry}.${sig}`);

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": `${COOKIE_NAME}=${cookieValue}; HttpOnly; Secure; SameSite=Lax; Path=/admin; Max-Age=${SESSION_LIFETIME_MS / 1000}`,
    },
  });
};
