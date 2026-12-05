// Shared by login.ts and change-password.ts.
// ponytail: one global pepper (not a per-user salt) — fine for a single admin account;
// move to per-user salted hashes if this ever grows past one login.
export async function hashPassword(password: string, pepper: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${password}:${pepper}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
