/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME, hmacHex, timingSafeEqual } from "./_middleware";
import { hashPassword } from "./password";

interface Env {
  DB: D1Database;
  ADMIN_EMAIL?: string;
  PASSWORD_PEPPER?: string;
  SESSION_SECRET?: string;
}

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_EMAIL || !env.PASSWORD_PEPPER || !env.SESSION_SECRET) {
    return new Response("Admin not configured.", { status: 503 });
  }

  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");

  const row = await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id = 1").first<{
    password_hash: string;
  }>();

  const emailOk = timingSafeEqual(email, env.ADMIN_EMAIL.toLowerCase());
  const hashOk = row ? timingSafeEqual(await hashPassword(password, env.PASSWORD_PEPPER), row.password_hash) : false;

  if (!emailOk || !hashOk) {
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
