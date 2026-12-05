/// <reference types="@cloudflare/workers-types" />

interface Env {
  DB: D1Database;
}

// Blank input clears the number; anything else must be a non-negative number.
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env, data } = context;
  if (!(data as { authed?: boolean }).authed) {
    return new Response("Unauthorized", { status: 401 });
  }

  const form = await request.formData();
  const id = String(form.get("id") || "");
  const fee = num(form.get("fee_npr"));
  const worker = num(form.get("worker_pay_npr"));
  const cost = num(form.get("cost_npr"));
  const hours = num(form.get("hours"));

  if (!id || [fee, worker, cost, hours].some(Number.isNaN)) {
    return new Response("Invalid request", { status: 400 });
  }

  await env.DB.prepare(
    "UPDATE enquiries SET fee_npr = ?, worker_pay_npr = ?, cost_npr = ?, hours = ? WHERE id = ?",
  )
    .bind(fee, worker, cost, hours, id)
    .run();

  return Response.redirect(new URL("/admin", request.url).toString(), 302);
};
