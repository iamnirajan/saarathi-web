// Shared by login.ts and change-password.ts.
// New hashes are PBKDF2-SHA256 with a random salt: "pbkdf2$<iterations>$<saltHex>$<hashHex>".
// Old hashes (plain SHA-256 of "password:pepper", 64 hex chars) still verify once, then login.ts upgrades them.
import { sha256Hex, timingSafeEqual } from "../security";

const ITERATIONS = 100_000; // the maximum Cloudflare Workers allows for PBKDF2

const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));

async function pbkdf2(password: string, pepper: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${password}:${pepper}`), "PBKDF2", false, [
    "deriveBits",
  ]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}

export async function hashPassword(password: string, pepper: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${await pbkdf2(password, pepper, salt, ITERATIONS)}`;
}

/** `legacy` means the stored hash is the old fast SHA-256 kind and should be re-hashed. */
export async function verifyPassword(password: string, stored: string, pepper: string) {
  if (stored.startsWith("pbkdf2$")) {
    const [, iter, salt, hash] = stored.split("$");
    const ok = timingSafeEqual(await pbkdf2(password, pepper, fromHex(salt), Number(iter)), hash);
    return { ok, legacy: false };
  }
  return { ok: timingSafeEqual(await sha256Hex(`${password}:${pepper}`), stored), legacy: true };
}
