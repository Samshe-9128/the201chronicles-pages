-- Cellblock 201 · Cloudflare D1 Schema (5-Tier Role Hierarchy + Dedicated Snapshots & Tamper-Proof Audit Logs)
CREATE TABLE IF NOT EXISTS site_kv (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  username TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  salt TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  pass_recovery TEXT DEFAULT '',
  is_owner INTEGER DEFAULT 0,
  is_suspended INTEGER DEFAULT 0,
  role_tier TEXT DEFAULT 'moderator',
  rank INTEGER DEFAULT 40,
  perms_json TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  label TEXT NOT NULL,
  is_owner INTEGER DEFAULT 0,
  role_tier TEXT DEFAULT 'member',
  rank INTEGER DEFAULT 10,
  perms_json TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS vip_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  alliance TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS submissions (
  receipt_code TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  info TEXT DEFAULT '',
  body TEXT DEFAULT '',
  status TEXT DEFAULT 'Pending review',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS snapshots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_by TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_username TEXT NOT NULL,
  actor_label TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  category TEXT NOT NULL,
  action TEXT NOT NULL,
  target_section TEXT DEFAULT '',
  target_item TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  source TEXT DEFAULT 'server',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_username ON sessions(username);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_snapshots_created_at ON snapshots(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_username);
CREATE INDEX IF NOT EXISTS idx_audit_logs_category ON audit_logs(category);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_username_lower ON admins(LOWER(username));
