PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS talaan_vouchers (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  code_prefix TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','redeemed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  redeemed_at TEXT,
  license_id TEXT
);

CREATE TABLE IF NOT EXISTS talaan_licenses (
  id TEXT PRIMARY KEY,
  voucher_id TEXT NOT NULL UNIQUE REFERENCES talaan_vouchers(id),
  owner_name TEXT NOT NULL,
  store_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  device_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked','transfer_pending')),
  activated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT,
  transfer_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_talaan_vouchers_status ON talaan_vouchers(status, created_at);
CREATE INDEX IF NOT EXISTS idx_talaan_licenses_mobile ON talaan_licenses(mobile);
CREATE INDEX IF NOT EXISTS idx_talaan_licenses_status ON talaan_licenses(status);
