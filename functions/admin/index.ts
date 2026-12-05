/// <reference types="@cloudflare/workers-types" />

interface Env {
  DB: D1Database;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const page = (body: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Saarathi — Admin</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body{font-family:system-ui,-apple-system,sans-serif;margin:0;padding:24px;background:#E8F0FA;color:#34465F}
  h1{color:#0B2E5C;margin:0 0 4px;font-size:24px}
  a{color:#B45F00}
</style>
</head>
<body>${body}</body>
</html>`;

function loginForm(showError: boolean) {
  return page(`
    <div style="max-width:380px;margin:80px auto;background:#fff;border-radius:16px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
      <h1>Saarathi admin</h1>
      <p style="margin:0 0 20px">Sign in to see enquiries and metrics.</p>
      ${showError ? `<p style="color:#b91c1c;margin:0 0 16px">Incorrect email or password.</p>` : ""}
      <form method="POST" action="/admin/login" style="display:flex;flex-direction:column;gap:12px">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:14px">
          Email
          <input type="email" name="email" required autocomplete="username"
            style="padding:10px 12px;border:1px solid #D6E0ED;border-radius:8px;font-size:15px">
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:14px">
          Password
          <input type="password" name="password" required autocomplete="current-password"
            style="padding:10px 12px;border:1px solid #D6E0ED;border-radius:8px;font-size:15px">
        </label>
        <button type="submit"
          style="margin-top:8px;padding:12px;border:none;border-radius:999px;background:#0B2E5C;color:#fff;font-size:15px;font-weight:700;cursor:pointer">
          Log in
        </button>
      </form>
    </div>
  `);
}

function statTile(label: string, value: string | number) {
  return `<div style="background:#fff;border-radius:12px;padding:18px 20px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
    <div style="font-size:28px;font-weight:800;color:#0B2E5C">${esc(value)}</div>
    <div style="font-size:13px;color:#34465F">${esc(label)}</div>
  </div>`;
}

function breakdownList(title: string, rows: { label: string; n: number }[]) {
  const items = rows
    .map(
      (r) =>
        `<li style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #F0F4FA">
          <span>${esc(r.label)}</span><span style="font-weight:700;color:#0B2E5C">${r.n}</span>
        </li>`,
    )
    .join("");
  return `<div style="background:#fff;border-radius:12px;padding:18px 20px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
    <h3 style="margin:0 0 8px;font-size:15px;color:#0B2E5C">${esc(title)}</h3>
    <ul style="list-style:none;margin:0;padding:0;font-size:14px">${items || "<li>No data yet.</li>"}</ul>
  </div>`;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request, data } = context;
  const authed = (data as { authed?: boolean }).authed;

  if (!authed) {
    const showError = new URL(request.url).searchParams.get("error") === "1";
    return new Response(loginForm(showError), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const todayPrefix = `${new Date().toISOString().slice(0, 10)}%`;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [totalR, todayR, last7R, clicksR, byServiceR, byCountryR, leadsR] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE created_at LIKE ?").bind(todayPrefix),
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE created_at > ?").bind(sevenDaysAgo),
    env.DB.prepare("SELECT COUNT(*) AS n FROM clicks"),
    env.DB.prepare("SELECT service AS label, COUNT(*) AS n FROM enquiries GROUP BY service ORDER BY n DESC"),
    env.DB.prepare("SELECT country AS label, COUNT(*) AS n FROM enquiries GROUP BY country ORDER BY n DESC LIMIT 8"),
    env.DB.prepare(
      `SELECT id, name, country, whatsapp, email, service, nepal_location, details,
              preferred_contact, status, utm_source, utm_campaign, created_at
       FROM enquiries ORDER BY created_at DESC LIMIT 500`,
    ),
  ]);

  const total = (totalR.results[0] as { n: number })?.n ?? 0;
  const today = (todayR.results[0] as { n: number })?.n ?? 0;
  const last7 = (last7R.results[0] as { n: number })?.n ?? 0;
  const clicks = (clicksR.results[0] as { n: number })?.n ?? 0;
  const conversion = clicks > 0 ? `${Math.round((total / clicks) * 100)}%` : "—";

  const leads = leadsR.results as Record<string, unknown>[];
  const rows = leads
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

  const body = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <h1>Saarathi admin</h1>
      <a href="/admin/logout">Log out</a>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;margin-bottom:20px">
      ${statTile("Total enquiries", total)}
      ${statTile("Today", today)}
      ${statTile("Last 7 days", last7)}
      ${statTile("WhatsApp clicks", clicks)}
      ${statTile("Enquiries / click", conversion)}
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-bottom:24px">
      ${breakdownList("By service", (byServiceR.results as { label: string; n: number }[]) || [])}
      ${breakdownList("By country", (byCountryR.results as { label: string; n: number }[]) || [])}
    </div>

    <p style="margin:0 0 8px;font-size:14px">Leads (newest first, max 500):</p>
    <div style="overflow-x:auto;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
    <table style="border-collapse:collapse;width:100%;background:#fff;min-width:1100px">
      <thead><tr>
        ${["When", "ID", "Name", "Country", "WhatsApp", "Email", "Service", "Nepal location", "Details", "Prefers", "Status", "UTM"]
          .map((h) => `<th style="background:#0B2E5C;color:#fff;padding:10px 12px;text-align:left;font-size:13px;position:sticky;top:0">${h}</th>`)
          .join("")}
      </tr></thead>
      <tbody>${rows || `<tr><td colspan="12" style="padding:12px">No enquiries yet.</td></tr>`}</tbody>
    </table>
    </div>
    <style>
      td{padding:10px 12px;font-size:13px;border-bottom:1px solid #E3EAF3;vertical-align:top}
      tr:hover{background:#F6F9FD}
      td.details{max-width:280px}
    </style>
  `;

  return new Response(page(body), { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
