/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME } from "./_middleware";

interface Env {
  DB: D1Database;
}

// POST only (a form button), so a link on another site cannot log you out.
export const onRequestPost: PagesFunction<Env> = async ({ env, data }) => {
  // Bumping the epoch invalidates the session everywhere, not just in this browser.
  if ((data as { authed?: boolean }).authed) {
    await env.DB.prepare("UPDATE admin_auth SET session_epoch = session_epoch + 1 WHERE id = 1").run();
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=0`,
    },
  });
};
