/// <reference types="@cloudflare/workers-types" />
import { validateEnquiry, isHoneypotFilled } from "../../src/lib/validate.js";
import { hashIp, isLocalhost, withHeaders } from "../security";

interface Env {
  DB: D1Database;
  TURNSTILE_SECRET?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  FROM_EMAIL?: string;
  IP_SALT?: string;
}

const json = (body: unknown, status = 200) =>
  withHeaders(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// DNS-over-HTTPS lookup: does this domain have mail servers (MX) or at least an address (A)?
// Fails open on any lookup problem so a DNS hiccup never blocks a real customer.
async function emailDomainCanReceive(domain: string): Promise<boolean> {
  try {
    for (const type of ["MX", "A"]) {
      const res = await fetch(
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`,
        { headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(2500) },
      );
      if (!res.ok) return true;
      const dns = (await res.json()) as { Status?: number; Answer?: unknown[] };
      if (dns.Status === 3) return false; // NXDOMAIN: the domain does not exist
      if (dns.Answer?.length) return true;
    }
    return false;
  } catch {
    return true;
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const { request, env } = context;

    // Browsers always say where a request came from; if it names another site, refuse it.
    const origin = request.headers.get("Origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) {
      return json({ ok: false, errors: { _: "Forbidden" } }, 403);
    }

    // Only JSON, and small: a real enquiry is well under 4 KB.
    if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
      return json({ ok: false, errors: { _: "Invalid request body" } }, 415);
    }
    const raw = await request.text();
    if (raw.length > 8000) return json({ ok: false, errors: { _: "Request too large" } }, 413);

    let body: any;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, errors: { _: "Invalid request body" } }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ ok: false, errors: { _: "Invalid request body" } }, 400);
    }

    // Honeypot: pretend success to the bot. "ENQ-REJECTED" is a fake id, never saved or emailed.
    if (isHoneypotFilled(body)) return json({ ok: true, id: "ENQ-REJECTED" });

    // From here on only the validated, normalised copy is used (never the raw body).
    const { errors, clean } = validateEnquiry(body);
    if (Object.keys(errors).length > 0) return json({ ok: false, errors }, 400);

    // Rate limit: 5 enquiries / 10 min per hashed IP.
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await hashIp(ip, env.IP_SALT);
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
    } else if (!isLocalhost(request)) {
      // Fail closed: without the secret anyone could post through bots, so refuse rather than skip the check.
      console.error("TURNSTILE_SECRET not set: refusing enquiry");
      return json({ ok: false, error: "Something went wrong. Please message us on WhatsApp instead.", whatsapp: true }, 503);
    }

    // The email's domain must be able to receive mail (fails open if the DNS lookup itself is down).
    if (clean.email && !(await emailDomainCanReceive(clean.email.split("@")[1]))) {
      return json({ ok: false, errors: { email: "That email address doesn't look real. Please check it." } }, 400);
    }

    // Repeats are kept (they may be leads) but flagged: the same phone or email asking for the same
    // service within 24h is linked to the first enquiry so you can see it is one customer.
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { results: prior } = await env.DB.prepare(
      `SELECT id, service FROM enquiries
       WHERE created_at > ? AND ((? != '' AND whatsapp = ?) OR (? != '' AND email = ?))`,
    )
      .bind(dayAgo, clean.whatsapp, clean.whatsapp, clean.email, clean.email)
      .all<{ id: string; service: string }>();
    const duplicateOf = prior.find((p) => p.service === clean.service)?.id ?? null;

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
          preferred_contact, consent, utm_source, utm_campaign, status, created_at, ip_hash, duplicate_of)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
      )
        .bind(
          id,
          clean.name,
          clean.country,
          clean.whatsapp || null,
          clean.email || null,
          clean.service,
          clean.nepalLocation || null,
          clean.details,
          clean.preferredContact,
          clean.consent ? 1 : 0,
          clean.utm.source || null,
          clean.utm.campaign || null,
          createdAt,
          ipHash,
          duplicateOf,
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
          ["Name", clean.name],
          ["Country", clean.country],
          ["WhatsApp", clean.whatsapp],
          ["Email", clean.email],
          ["Service", clean.service],
          ["Nepal location", clean.nepalLocation],
          ["Details", clean.details],
          ["Preferred contact", clean.preferredContact],
          ["UTM source", clean.utm.source],
          ["UTM campaign", clean.utm.campaign],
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
            subject: (duplicateOf ? `Repeat of ${duplicateOf}: ` : "New enquiry ") + id,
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
