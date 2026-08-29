-- Venue Westgate initial schema

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE finance_snapshots (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  period_label TEXT NOT NULL,
  net_amount REAL NOT NULL,
  income REAL NOT NULL,
  expense REAL NOT NULL,
  run_rate_net REAL,
  run_rate_income REAL,
  run_rate_expense REAL,
  balance_sheet_json TEXT,
  budget_items_json TEXT NOT NULL DEFAULT '[]',
  budget_options_json TEXT NOT NULL DEFAULT '[]',
  savings_options_json TEXT NOT NULL DEFAULT '[]',
  source_file_hash TEXT,
  imported_by TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (imported_by) REFERENCES users(id)
);

CREATE TABLE finance_import_logs (
  id TEXT PRIMARY KEY,
  snapshot_id TEXT,
  warnings_json TEXT NOT NULL DEFAULT '[]',
  errors_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  FOREIGN KEY (snapshot_id) REFERENCES finance_snapshots(id)
);

CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE payment_info (
  id TEXT PRIMARY KEY,
  bank_name TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  qr_image_key TEXT,
  instructions TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE contacts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role_label TEXT NOT NULL,
  phone TEXT,
  line_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE repair_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE repair_tickets (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  house_no TEXT NOT NULL,
  description TEXT NOT NULL,
  image_keys_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'open',
  line_user_id TEXT,
  line_display_name TEXT,
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES repair_categories(id)
);

CREATE TABLE facilities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE facility_slots (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  slot_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  slot_id TEXT NOT NULL,
  house_no TEXT NOT NULL,
  line_user_id TEXT,
  line_display_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (slot_id) REFERENCES facility_slots(id)
);

CREATE TABLE liff_sessions (
  line_user_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  picture_url TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_finance_status ON finance_snapshots(status, published_at);
CREATE INDEX idx_announcements_published ON announcements(published_at DESC);
CREATE INDEX idx_repair_tickets_status ON repair_tickets(status, created_at DESC);
CREATE INDEX idx_facility_slots_date ON facility_slots(slot_date, facility_id);
CREATE INDEX idx_bookings_slot ON bookings(slot_id, status);
