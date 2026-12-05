/// <reference types="@cloudflare/workers-types" />
import { STATUSES } from "./status";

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

function loginForm(error: string, notice: string) {
  return page(`
    <div style="max-width:380px;margin:80px auto;background:#fff;border-radius:16px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
      <h1>Saarathi admin</h1>
      <p style="margin:0 0 20px">Sign in to see enquiries and metrics.</p>
      ${notice ? `<p style="color:#166534;margin:0 0 16px">${esc(notice)}</p>` : ""}
      ${error ? `<p style="color:#b91c1c;margin:0 0 16px">${esc(error)}</p>` : ""}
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
  const { authed, nonce } = data as { authed?: boolean; nonce?: string };

  if (!authed) {
    const q = new URL(request.url).searchParams;
    const error =
      q.get("error") === "2"
        ? "Too many failed attempts. Please wait 15 minutes and try again."
        : q.get("error")
          ? "Incorrect email or password."
          : "";
    const notice = q.get("pwchanged") === "1" ? "Password updated. Please log in again." : "";
    return new Response(loginForm(error, notice), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const todayPrefix = `${new Date().toISOString().slice(0, 10)}%`;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [totalR, todayR, last7R, clicksR, byServiceR, byCountryR, leadsR, scoreR] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE created_at LIKE ?").bind(todayPrefix),
    env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE created_at > ?").bind(sevenDaysAgo),
    env.DB.prepare("SELECT COUNT(*) AS n FROM clicks"),
    env.DB.prepare("SELECT service AS label, COUNT(*) AS n FROM enquiries GROUP BY service ORDER BY n DESC"),
    env.DB.prepare("SELECT country AS label, COUNT(*) AS n FROM enquiries GROUP BY country ORDER BY n DESC LIMIT 8"),
    env.DB.prepare(
      `SELECT id, name, country, whatsapp, email, service, nepal_location, details,
              preferred_contact, status, utm_source, utm_campaign, created_at, duplicate_of,
              fee_npr, worker_pay_npr, cost_npr, hours
       FROM enquiries ORDER BY created_at DESC LIMIT 500`,
    ),
    // Pilot scorecard: one row per service. A "paid job" is any enquiry with a fee entered.
    env.DB.prepare(
      `SELECT service,
              COUNT(*) AS enquiries,
              COUNT(fee_npr) AS jobs,
              COALESCE(SUM(fee_npr), 0) AS fee,
              COALESCE(SUM(fee_npr), 0) - COALESCE(SUM(worker_pay_npr), 0) - COALESCE(SUM(cost_npr), 0) AS profit,
              COALESCE(SUM(hours), 0) AS hours
       FROM enquiries GROUP BY service ORDER BY jobs DESC, enquiries DESC`,
    ),
  ]);

  const total = (totalR.results[0] as { n: number })?.n ?? 0;
  const today = (todayR.results[0] as { n: number })?.n ?? 0;
  const last7 = (last7R.results[0] as { n: number })?.n ?? 0;
  const clicks = (clicksR.results[0] as { n: number })?.n ?? 0;
  const conversion = clicks > 0 ? `${Math.round((total / clicks) * 100)}%` : "—";

  const params = new URL(request.url).searchParams;
  const pwChanged = params.get("pwchanged") === "1";
  const pwError = params.get("pwerror");
  const pwErrorMessage: Record<string, string> = {
    wrong: "Current password is incorrect.",
    short: "New password must be at least 12 characters.",
    mismatch: "New password and confirmation don't match.",
    nouser: "Admin account not set up.",
  };

  const leads = leadsR.results as Record<string, unknown>[];
  const rows = leads
    .map((r) => {
      const waDigits = String(r.whatsapp ?? "").replace(/[^\d]/g, "");
      const utm = [r.utm_source, r.utm_campaign].filter(Boolean).map(esc).join(" / ") || "—";
      return `<tr>
        <td>${esc(r.created_at)}</td>
        <td>${esc(r.id)}${r.duplicate_of ? `<br><span style="font-size:11px;color:#B45F00">repeat of ${esc(r.duplicate_of)}</span>` : ""}</td>
        <td>${esc(r.name)}</td>
        <td>${esc(r.country)}</td>
        <td>${waDigits ? `<a href="https://wa.me/${waDigits}" target="_blank" rel="noopener">${esc(r.whatsapp)}</a>` : esc(r.whatsapp)}</td>
        <td>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : "—"}</td>
        <td>${esc(r.service)}</td>
        <td>${esc(r.nepal_location) || "—"}</td>
        <td class="details">${esc(r.details)}</td>
        <td>${esc(r.preferred_contact)}</td>
        <td>
          <form method="POST" action="/admin/status" style="margin:0">
            <input type="hidden" name="id" value="${esc(r.id)}">
            <select name="status" data-auto
              style="padding:4px 6px;border:1px solid #D6E0ED;border-radius:6px;font-size:13px">
              ${STATUSES.map(
                (s) => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s}</option>`,
              ).join("")}
            </select>
          </form>
        </td>
        <td>${utm}</td>
        <td>
          <form method="POST" action="/admin/job" style="margin:0;display:flex;gap:4px;align-items:center">
            <input type="hidden" name="id" value="${esc(r.id)}">
            ${(
              [
                ["fee_npr", "fee"],
                ["worker_pay_npr", "worker"],
                ["cost_npr", "cost"],
                ["hours", "hrs"],
              ] as const
            )
              .map(
                ([k, ph]) =>
                  `<input name="${k}" type="number" min="0" step="any" placeholder="${ph}" value="${esc(r[k])}"
                    style="width:62px;padding:4px 6px;border:1px solid #D6E0ED;border-radius:6px;font-size:13px">`,
              )
              .join("")}
            <button type="submit" style="padding:4px 10px;border:none;border-radius:6px;background:#0B2E5C;color:#fff;font-size:12px;cursor:pointer">Save</button>
          </form>
        </td>
      </tr>`;
    })
    .join("");

  const score = scoreR.results as {
    service: string;
    enquiries: number;
    jobs: number;
    fee: number;
    profit: number;
    hours: number;
  }[];
  const scoreRows = score
    .map(
      (s) => `<tr>
        <td>${esc(s.service)}</td><td>${s.enquiries}</td><td>${s.jobs}</td>
        <td>${s.fee}</td><td style="font-weight:700;color:${s.profit < 0 ? "#b91c1c" : "#166534"}">${s.profit}</td>
        <td>${s.hours > 0 ? Math.round(s.profit / s.hours) : "—"}</td>
      </tr>`,
    )
    .join("");

  const body = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;position:relative">
      <h1>Saarathi admin</h1>
      <div style="display:flex;gap:16px;align-items:center">
        <details>
          <summary style="cursor:pointer;color:#B45F00;font-size:14px">Change password</summary>
          <form method="POST" action="/admin/change-password"
            style="position:absolute;right:24px;margin-top:8px;background:#fff;border-radius:12px;padding:20px;
                   box-shadow:0 4px 16px rgba(0,0,0,.15);display:flex;flex-direction:column;gap:10px;width:260px;z-index:10">
            <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">
              Current password
              <input type="password" name="current_password" required autocomplete="current-password"
                style="padding:8px 10px;border:1px solid #D6E0ED;border-radius:8px;font-size:14px">
            </label>
            <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">
              New password
              <input type="password" name="new_password" required minlength="12" autocomplete="new-password"
                style="padding:8px 10px;border:1px solid #D6E0ED;border-radius:8px;font-size:14px">
            </label>
            <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">
              Confirm new password
              <input type="password" name="confirm_password" required minlength="12" autocomplete="new-password"
                style="padding:8px 10px;border:1px solid #D6E0ED;border-radius:8px;font-size:14px">
            </label>
            <button type="submit"
              style="margin-top:4px;padding:10px;border:none;border-radius:999px;background:#0B2E5C;color:#fff;font-size:14px;font-weight:700;cursor:pointer">
              Update password
            </button>
          </form>
        </details>
        <a href="/admin/export">Download all leads (CSV)</a>
        <form method="POST" action="/admin/logout" style="margin:0">
          <button type="submit" style="background:none;border:none;padding:0;color:#B45F00;font:inherit;text-decoration:underline;cursor:pointer">Log out</button>
        </form>
      </div>
    </div>

    ${pwChanged ? `<p style="background:#dcfce7;color:#166534;padding:10px 14px;border-radius:8px;margin:0 0 16px">Password updated.</p>` : ""}
    ${pwError ? `<p style="background:#fee2e2;color:#b91c1c;padding:10px 14px;border-radius:8px;margin:0 0 16px">${esc(pwErrorMessage[pwError] || "Could not change password.")}</p>` : ""}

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

    <p style="margin:0 0 8px;font-size:14px">Pilot scorecard (NPR). Enter fee, worker pay, other cost and hours on a lead below; a lead with a fee counts as a paid job.</p>
    <div style="overflow-x:auto;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08);margin-bottom:24px">
    <table style="border-collapse:collapse;width:100%;background:#fff">
      <thead><tr>
        ${["Service", "Enquiries", "Paid jobs", "Fees", "Profit", "Profit / hour"]
          .map((h) => `<th style="background:#0B2E5C;color:#fff;padding:10px 12px;text-align:left;font-size:13px">${h}</th>`)
          .join("")}
      </tr></thead>
      <tbody>${scoreRows || `<tr><td colspan="6" style="padding:12px">No data yet.</td></tr>`}</tbody>
    </table>
    </div>

    <p style="margin:0 0 8px;font-size:14px">Leads (newest first; this page shows the latest 500, the CSV download has every lead):</p>
    <div style="overflow-x:auto;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
    <table style="border-collapse:collapse;width:100%;background:#fff;min-width:1500px">
      <thead><tr>
        ${["When", "ID", "Name", "Country", "WhatsApp", "Email", "Service", "Nepal location", "Details", "Prefers", "Status", "UTM", "Job numbers"]
          .map((h) => `<th style="background:#0B2E5C;color:#fff;padding:10px 12px;text-align:left;font-size:13px;position:sticky;top:0">${h}</th>`)
          .join("")}
      </tr></thead>
      <tbody>${rows || `<tr><td colspan="13" style="padding:12px">No enquiries yet.</td></tr>`}</tbody>
    </table>
    </div>
    <script nonce="${nonce}">
      // Status dropdowns save as soon as they change (inline onchange is blocked by the page's CSP).
      document.addEventListener("change", (e) => {
        const t = e.target;
        if (t instanceof HTMLSelectElement && t.hasAttribute("data-auto")) t.form.submit();
      });
    </script>
    <style>
      td{padding:10px 12px;font-size:13px;border-bottom:1px solid #E3EAF3;vertical-align:top}
      tr:hover{background:#F6F9FD}
      td.details{max-width:280px}
    </style>
  `;

  return new Response(page(body), { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
