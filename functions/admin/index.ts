/// <reference types="@cloudflare/workers-types" />

// Read-only leads list. Not linked from the site — reached only by going to /admin
// directly, and protected by _middleware.ts's Basic Auth either way.
interface Env {
  DB: D1Database;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { results } = await env.DB.prepare(
    `SELECT id, name, country, whatsapp, email, service, nepal_location, details,
            preferred_contact, status, utm_source, utm_campaign, created_at
     FROM enquiries ORDER BY created_at DESC LIMIT 500`,
  ).all();

  const rows = (results as Record<string, unknown>[])
    .map((r) => {
      const waDigits = String(r.whatsapp ?? "").replace(/[^\d]/g, "");
      const utm = [r.utm_source, r.utm_campaign].filter(Boolean).map(esc).join(" / ") || "—";
      return `<tr>
        <td>${esc(r.created_at)}</td>
        <td>${esc(r.id)}</td>
        <td>${esc(r.name)}</td>
        <td>${esc(r.country)}</td>
        <td>${waDigits ? `<a href="https://wa.me/${waDigits}" target="_blank" rel="noopener">${esc(r.whatsapp)}</a>` : esc(r.whatsapp)}</td>
        <td>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : "—"}</td>
        <td>${esc(r.service)}</td>
        <td>${esc(r.nepal_location) || "—"}</td>
        <td class="details">${esc(r.details)}</td>
        <td>${esc(r.preferred_contact)}</td>
        <td>${esc(r.status)}</td>
        <td>${utm}</td>
      </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Saarathi — Enquiries</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body{font-family:system-ui,-apple-system,sans-serif;margin:0;padding:24px;background:#E8F0FA;color:#34465F}
  h1{color:#0B2E5C;margin:0 0 4px;font-size:24px}
  p.sub{margin:0 0 20px}
  .count{color:#0B2E5C;font-weight:700}
  .wrap{overflow-x:auto;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
  table{border-collapse:collapse;width:100%;background:#fff;min-width:1100px}
  th,td{padding:10px 12px;text-align:left;font-size:13px;border-bottom:1px solid #E3EAF3;vertical-align:top}
  th{background:#0B2E5C;color:#fff;position:sticky;top:0}
  tr:hover{background:#F6F9FD}
  td.details{max-width:280px}
  a{color:#B45F00}
</style>
</head>
<body>
  <h1>Saarathi enquiries</h1>
  <p class="sub"><span class="count">${results.length}</span> most recent (max 500), newest first</p>
  <div class="wrap">
  <table>
    <thead><tr>
      <th>When</th><th>ID</th><th>Name</th><th>Country</th><th>WhatsApp</th><th>Email</th>
      <th>Service</th><th>Nepal location</th><th>Details</th><th>Prefers</th><th>Status</th><th>UTM</th>
    </tr></thead>
    <tbody>${rows || `<tr><td colspan="12">No enquiries yet.</td></tr>`}</tbody>
  </table>
  </div>
</body>
</html>`;

  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
