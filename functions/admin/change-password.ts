/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME } from "./_middleware";
import { hashPassword, verifyPassword } from "./password";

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

  if (!(await verifyPassword(current, row.password_hash, env.PASSWORD_PEPPER)).ok) return fail("wrong");
  if (next.length < 12) return fail("short");
  if (next !== confirm) return fail("mismatch");

  // Changing the password also bumps session_epoch, so every old session (including a stolen one) stops working.
  await env.DB.prepare(
    "UPDATE admin_auth SET password_hash = ?, updated_at = ?, session_epoch = session_epoch + 1 WHERE id = 1",
  )
    .bind(await hashPassword(next, env.PASSWORD_PEPPER), new Date().toISOString())
    .run();

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin?pwchanged=1",
      "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=0`,
    },
  });
};
