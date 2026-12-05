/// <reference types="@cloudflare/workers-types" />
import { COOKIE_NAME } from "./_middleware";

export const onRequestGet: PagesFunction = async () => {
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/admin; Max-Age=0`,
    },
  });
};
