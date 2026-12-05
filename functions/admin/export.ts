/// <reference types="@cloudflare/workers-types" />

interface Env {
  DB: D1Database;
}

const COLUMNS = [
  "id", "created_at", "name", "country", "whatsapp", "email", "service", "nepal_location", "details",
  "preferred_contact", "status", "duplicate_of", "utm_source", "utm_campaign",
  "fee_npr", "worker_pay_npr", "cost_npr", "hours",
];

// Cells starting with = + - @ would run as formulas when opened in Excel or Sheets, so they get a leading quote.
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
};

// Every lead, every column, no limit: the backup you can always take.
export const onRequestGet: PagesFunction<Env> = async ({ env, data }) => {
  if (!(data as { authed?: boolean }).authed) return new Response("Unauthorized", { status: 401 });

  const { results } = await env.DB.prepare(`SELECT ${COLUMNS.join(", ")} FROM enquiries ORDER BY created_at DESC`).all();
  const csv = [COLUMNS.join(","), ...results.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="saarathi-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
};
