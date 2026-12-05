-- Single-row table holding the admin password hash, so it can be changed
-- from the admin portal itself (D1 writes take effect immediately, unlike
-- a Cloudflare secret which needs a redeploy).
CREATE TABLE admin_auth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
