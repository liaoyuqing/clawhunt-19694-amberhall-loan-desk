-- AMBERHALL 初始版（单标本借展）数据库结构。
PRAGMA foreign_keys = OFF;
CREATE TABLE institutions (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE specimens (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('holotype', 'syntype', 'regular')),
  locality TEXT NOT NULL,
  collected_year INTEGER NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  institution_id INTEGER NOT NULL REFERENCES institutions(id),
  requester TEXT NOT NULL,
  purpose TEXT NOT NULL,
  specimen_id INTEGER REFERENCES specimens(id),
  outbound_at TEXT NOT NULL,
  due_at TEXT NOT NULL,
  status TEXT,
  reject_reason TEXT,
  shipped_at TEXT,
  returned_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER REFERENCES loans(id) ON DELETE CASCADE,
  specimen_id INTEGER REFERENCES specimens(id),
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  reason TEXT,
  condition TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_loans_specimen ON loans(specimen_id);
CREATE INDEX idx_events_loan ON events(loan_id);
CREATE INDEX idx_events_specimen ON events(specimen_id);
PRAGMA foreign_keys = ON;
