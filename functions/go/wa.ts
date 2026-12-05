/// <reference types="@cloudflare/workers-types" />

import { hashIp } from "../security";

interface Env {
  DB: D1Database;
  IP_SALT?: string;
}

// TODO: keep in sync with src/config/site.ts whatsappNumber until these are unified
const WHATSAPP_NUMBER = "9779860559045";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  // Only plain short labels are logged (the real ones are our service names), and the message is capped.
  const rawService = url.searchParams.get("s") || "";
  const service = /^[\w &-]{1,40}$/.test(rawService) ? rawService : "unknown";
  const text = (url.searchParams.get("text") || "Hi Saarathi, I need help with").slice(0, 300);

  // Analytics must never block the redirect.
  try {
    const ipHash = await hashIp(context.request.headers.get("CF-Connecting-IP") || "unknown", context.env.IP_SALT);
    // At most 30 logged clicks per person per hour, so the table can't be flooded. The redirect always happens.
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await context.env.DB.prepare("SELECT COUNT(*) AS n FROM clicks WHERE ip_hash = ? AND created_at > ?")
      .bind(ipHash, since)
      .first<{ n: number }>();
    if ((recent?.n ?? 0) < 30) {
      await context.env.DB.prepare("INSERT INTO clicks (service, created_at, ip_hash) VALUES (?, ?, ?)")
        .bind(service, new Date().toISOString(), ipHash)
        .run();
    }
  } catch (err) {
    console.error("click log failed", err);
  }

  return Response.redirect(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, 302);
};
