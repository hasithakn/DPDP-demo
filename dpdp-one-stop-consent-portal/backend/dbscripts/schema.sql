-- DPDP One-Stop Consent Portal — Portal Backend Schema
-- Applied automatically by server.js on startup via better-sqlite3

CREATE TABLE IF NOT EXISTS dpo (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  name         TEXT DEFAULT '',
  email        TEXT DEFAULT '',
  phone        TEXT DEFAULT '',
  designation  TEXT DEFAULT 'Data Protection Officer',
  organization TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS users (
  username    TEXT PRIMARY KEY,
  role        TEXT DEFAULT 'customer',
  name        TEXT DEFAULT '',
  email       TEXT DEFAULT '',
  phone       TEXT DEFAULT '',
  password    TEXT DEFAULT '',
  createdAt   TEXT DEFAULT (datetime('now'))
);

-- Dynamic, per-user PII attributes stored as key-value rows.
-- Each row is one PII field for one user (e.g. key='dateOfBirth', label='Date of Birth', value='1990-05-12').
CREATE TABLE IF NOT EXISTS user_pii (
  username  TEXT NOT NULL,
  pii_key   TEXT NOT NULL,
  label     TEXT NOT NULL DEFAULT '',
  value     TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (username, pii_key)
);

CREATE TABLE IF NOT EXISTS grievances (
  id          TEXT PRIMARY KEY,
  userId      TEXT DEFAULT '',
  customer    TEXT DEFAULT '',
  subject     TEXT DEFAULT '',
  description TEXT DEFAULT '',
  submitted   TEXT DEFAULT (datetime('now')),
  deadline    TEXT DEFAULT '',
  status      TEXT DEFAULT 'Open',
  notes       TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS data_processors (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT DEFAULT 'Data Processor',
  callbackUrl TEXT DEFAULT '',
  status      TEXT DEFAULT 'Active'
);

