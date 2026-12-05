/// <reference types="@cloudflare/workers-types" />
import { validateEnquiry, isHoneypotFilled } from "../../src/lib/validate.js";

interface Env {
  DB: D1Database;
  TURNSTILE_SECRET?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  FROM_EMAIL?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const { request, env } = context;

    let body: any;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, errors: { _: "Invalid request body" } }, 400);
    }
    if (!body || typeof body !== "object") {
      return json({ ok: false, errors: { _: "Invalid request body" } }, 400);
    }

    // Honeypot: pretend success to the bot. "ENQ-REJECTED" is a fake id, never saved or emailed.
    if (isHoneypotFilled(body)) return json({ ok: true, id: "ENQ-REJECTED" });

    const { errors } = validateEnquiry(body);
    if (Object.keys(errors).length > 0) return json({ ok: false, errors }, 400);

    // Rate limit: 5 enquiries / 10 min per hashed IP.
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await sha256Hex(ip);
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM enquiries WHERE ip_hash = ? AND created_at > ?",
    )
      .bind(ipHash, since)
      .first<{ n: number }>();
    if ((recent?.n ?? 0) >= 5) {
      return json(
        { ok: false, error: "Too many requests. Please try again later or message us on WhatsApp." },
        429,
      );
    }

    // Turnstile
    if (env.TURNSTILE_SECRET) {
      const form = new FormData();
      form.set("secret", env.TURNSTILE_SECRET);
      form.set("response", String(body.turnstileToken ?? ""));
      form.set("remoteip", ip);
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: form,
      });
      const result = (await res.json()) as { success?: boolean };
      if (!result.success) {
        return json(
          { ok: false, errors: { turnstileToken: "Verification failed. Please try again." } },
          400,
        );
      }
    } else {
      console.warn("TURNSTILE_SECRET not set: Turnstile verification NOT enforced");
    }

    const now = new Date();
    const createdAt = now.toISOString();
    const day = createdAt.slice(0, 10);
    const yyyymmdd = day.replaceAll("-", "");
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE created_at LIKE ?")
      .bind(`${day}%`)
      .first<{ n: number }>();
    const count = row?.n ?? 0;
    // ponytail: count+1 can collide under concurrent submits; fine at pilot volume (BRD target: 30 jobs / 8 weeks), move to an autoincrement-based id if volume ever makes this 500.
    const makeId = (n: number) => `ENQ-${yyyymmdd}-${String(n).padStart(4, "0")}`;

    const insert = (id: string) =>
      env.DB.prepare(
        `INSERT INTO enquiries (id, name, country, whatsapp, email, service, nepal_location, details,
          preferred_contact, consent, utm_source, utm_campaign, status, created_at, ip_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
      )
        .bind(
          id,
          body.name,
          body.country,
          body.whatsapp,
          body.email || null,
          body.service,
          body.nepalLocation || null,
          body.details,
          body.preferredContact,
          body.consent ? 1 : 0,
          body.utm?.source || null,
          body.utm?.campaign || null,
          createdAt,
          ipHash,
        )
        .run();

    let id = makeId(count + 1);
    try {
      await insert(id);
    } catch (err) {
      if (!String(err).includes("UNIQUE")) throw err;
      id = makeId(count + 2);
      await insert(id); // second failure falls through to the 500 handler
    }

    // Notification email: best effort, enquiry is already saved.
    if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
      try {
        const fields: [string, unknown][] = [
          ["ID", id],
          ["Name", body.name],
          ["Country", body.country],
          ["WhatsApp", body.whatsapp],
          ["Email", body.email],
          ["Service", body.service],
          ["Nepal location", body.nepalLocation],
          ["Details", body.details],
          ["Preferred contact", body.preferredContact],
          ["UTM source", body.utm?.source],
          ["UTM campaign", body.utm?.campaign],
        ];
        const html = `<table border="1" cellpadding="6" style="border-collapse:collapse">${fields
          .map(([k, v]) => `<tr><th align="left">${k}</th><td>${esc(v)}</td></tr>`)
          .join("")}</table>`;
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.FROM_EMAIL || "Saarathi <onboarding@resend.dev>",
            to: [env.NOTIFY_EMAIL],
            subject: "New enquiry " + id,
            html,
          }),
        });
        if (!res.ok) console.error("Resend failed", res.status, await res.text());
      } catch (err) {
        console.error("Resend request threw", err);
      }
    } else {
      console.log("Email skipped: RESEND_API_KEY or NOTIFY_EMAIL not set");
    }

    return json({ ok: true, id });
  } catch (err) {
    console.error("enquiry handler failed", err);
    return json(
      { ok: false, error: "Something went wrong. Please message us on WhatsApp instead.", whatsapp: true },
      500,
    );
  }
};
