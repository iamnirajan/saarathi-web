/// <reference types="@cloudflare/workers-types" />
import { timingSafeEqual } from "./_middleware";
import { hashPassword } from "./password";

interface Env {
  DB: D1Database;
  PASSWORD_PEPPER?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env, data } = context;
  if (!(data as { authed?: boolean }).authed) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!env.PASSWORD_PEPPER) {
    return new Response("Admin not configured.", { status: 503 });
  }

  const form = await request.formData();
  const current = String(form.get("current_password") || "");
  const next = String(form.get("new_password") || "");
  const confirm = String(form.get("confirm_password") || "");

  const fail = (reason: string) =>
    Response.redirect(new URL(`/admin?pwerror=${reason}`, request.url).toString(), 302);

  const row = await env.DB.prepare("SELECT password_hash FROM admin_auth WHERE id = 1").first<{
    password_hash: string;
  }>();
  if (!row) return fail("nouser");

  const currentOk = timingSafeEqual(await hashPassword(current, env.PASSWORD_PEPPER), row.password_hash);
  if (!currentOk) return fail("wrong");
  if (next.length < 8) return fail("short");
  if (next !== confirm) return fail("mismatch");

  const newHash = await hashPassword(next, env.PASSWORD_PEPPER);
  await env.DB.prepare("UPDATE admin_auth SET password_hash = ?, updated_at = ? WHERE id = 1")
    .bind(newHash, new Date().toISOString())
    .run();

  return Response.redirect(new URL("/admin?pwchanged=1", request.url).toString(), 302);
};
