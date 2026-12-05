/// <reference types="@cloudflare/workers-types" />

interface Env {
  DB: D1Database;
}

export const STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env, data } = context;
  if (!(data as { authed?: boolean }).authed) {
    return new Response("Unauthorized", { status: 401 });
  }

  const form = await request.formData();
  const id = String(form.get("id") || "");
  const status = String(form.get("status") || "");

  if (!id || !(STATUSES as readonly string[]).includes(status)) {
    return new Response("Invalid request", { status: 400 });
  }

  await env.DB.prepare("UPDATE enquiries SET status = ? WHERE id = ?").bind(status, id).run();

  return Response.redirect(new URL("/admin", request.url).toString(), 302);
};
