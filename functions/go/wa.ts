/// <reference types="@cloudflare/workers-types" />

interface Env {
  DB: D1Database;
}

// TODO: keep in sync with src/config/site.ts whatsappNumber until these are unified
const WHATSAPP_NUMBER = "9779860559045";

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const service = url.searchParams.get("s") || "unknown";
  const text = url.searchParams.get("text") || "Hi Saarathi, I need help with";

  // Analytics must never block the redirect.
  try {
    const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
    await context.env.DB.prepare("INSERT INTO clicks (service, created_at, ip_hash) VALUES (?, ?, ?)")
      .bind(service, new Date().toISOString(), await sha256Hex(ip))
      .run();
  } catch (err) {
    console.error("click log failed", err);
  }

  return Response.redirect(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, 302);
};
