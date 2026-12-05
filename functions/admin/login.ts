/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME, hmacHex } from "./_middleware";
import { hashPassword, verifyPassword } from "./password";
import { hashIp, timingSafeEqual } from "../security";

interface Env {
  DB: D1Database;
  ADMIN_EMAIL?: string;
  PASSWORD_PEPPER?: string;
  SESSION_SECRET?: string;
  IP_SALT?: string;
}

const SESSION_LIFETIME_MS = 24 * 60 * 60 * 1000; // 1 day
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_TOTAL = 30; // across all IPs, so a botnet cannot just rotate addresses

const back = (request: Request, error: number) =>
  Response.redirect(new URL(`/admin?error=${error}`, request.url).toString(), 302);

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_EMAIL || !env.PASSWORD_PEPPER || !env.SESSION_SECRET) {
    return new Response("Admin not configured.", { status: 503 });
  }

  const ipHash = await hashIp(request.headers.get("CF-Connecting-IP") || "unknown", env.IP_SALT);
  const now = Date.now();
  const since = new Date(now - WINDOW_MS).toISOString();

  // Login attempts are an operational log, not customer data, so old ones are pruned.
  await env.DB.prepare("DELETE FROM login_attempts WHERE created_at < ?")
    .bind(new Date(now - 24 * 60 * 60 * 1000).toISOString())
    .run();
  const fails = await env.DB.prepare(
    "SELECT COUNT(*) AS total, SUM(ip_hash = ?) AS mine FROM login_attempts WHERE created_at > ?",
  )
    .bind(ipHash, since)
    .first<{ total: number; mine: number | null }>();
  if ((fails?.mine ?? 0) >= MAX_FAILS_PER_IP || (fails?.total ?? 0) >= MAX_FAILS_TOTAL) return back(request, 2);

  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");

  const row = await env.DB.prepare("SELECT password_hash, session_epoch FROM admin_auth WHERE id = 1").first<{
    password_hash: string;
    session_epoch: number;
  }>();

  // Always do both checks so a wrong email takes as long as a wrong password.
  const emailOk = timingSafeEqual(email, env.ADMIN_EMAIL.toLowerCase());
  const check = row ? await verifyPassword(password, row.password_hash, env.PASSWORD_PEPPER) : null;

  if (!emailOk || !check?.ok || !row) {
    await env.DB.prepare("INSERT INTO login_attempts (ip_hash, created_at) VALUES (?, ?)")
      .bind(ipHash, new Date(now).toISOString())
      .run();
    return back(request, 1);
  }

  // Old fast hashes are upgraded to PBKDF2 the first time their owner logs in.
  if (check.legacy) {
    await env.DB.prepare("UPDATE admin_auth SET password_hash = ?, updated_at = ? WHERE id = 1")
      .bind(await hashPassword(password, env.PASSWORD_PEPPER), new Date(now).toISOString())
      .run();
  }

  const expiry = now + SESSION_LIFETIME_MS;
  const payload = `${expiry}.${row.session_epoch}`;
  const cookieValue = encodeURIComponent(`${payload}.${await hmacHex(env.SESSION_SECRET, payload)}`);

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": `${COOKIE_NAME}=${cookieValue}; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=${SESSION_LIFETIME_MS / 1000}`,
    },
  });
};
