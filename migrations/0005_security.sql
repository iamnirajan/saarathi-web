-- Repeat enquiries are kept (they may be leads); this just points a repeat at the first one.
ALTER TABLE enquiries ADD COLUMN duplicate_of TEXT;

-- Bumping this logs every admin session out (used by logout and password change).
ALTER TABLE admin_auth ADD COLUMN session_epoch INTEGER NOT NULL DEFAULT 0;

-- Failed admin logins, for lockout. Operational log only: old rows are pruned, customer data never is.
CREATE TABLE login_attempts (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_login_attempts_created ON login_attempts(created_at);

CREATE INDEX idx_clicks_ip_created ON clicks(ip_hash, created_at);
