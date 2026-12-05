CREATE TABLE enquiries (
  id TEXT PRIMARY KEY,
  name TEXT,
  country TEXT,
  whatsapp TEXT,
  email TEXT,
  service TEXT,
  nepal_location TEXT,
  details TEXT,
  preferred_contact TEXT,
  consent INTEGER,
  utm_source TEXT,
  utm_campaign TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL,
  ip_hash TEXT
);
CREATE INDEX idx_enquiries_created_at ON enquiries(created_at);
CREATE INDEX idx_enquiries_ip_created ON enquiries(ip_hash, created_at);

CREATE TABLE clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service TEXT,
  created_at TEXT NOT NULL,
  ip_hash TEXT
);
