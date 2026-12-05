/// <reference types="@cloudflare/workers-types" />

// Protects everything under /admin/* with HTTP Basic Auth.
// ponytail: fixed username "admin", one shared password in ADMIN_PASSWORD — fine for
// a single founder checking leads; move to per-person logins if a team needs this.
interface Env {
  ADMIN_PASSWORD?: string;
}

const unauthorized = () =>
  new Response("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Saarathi admin"' },
  });

export const onRequest: PagesFunction<Env> = async ({ request, env, next }) => {
  if (!env.ADMIN_PASSWORD) {
    return new Response("Admin not configured: set the ADMIN_PASSWORD secret.", { status: 503 });
  }

  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Basic ")) return unauthorized();

  let decoded = "";
  try {
    decoded = atob(auth.slice(6));
  } catch {
    return unauthorized();
  }
  const [user, pass] = decoded.split(":");
  if (user !== "admin" || pass !== env.ADMIN_PASSWORD) return unauthorized();

  return next();
};
