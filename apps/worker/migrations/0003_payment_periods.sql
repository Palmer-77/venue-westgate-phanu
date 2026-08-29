CREATE TABLE payment_periods (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  amount REAL NOT NULL,
  upload_start TEXT NOT NULL,
  upload_end TEXT NOT NULL,
  instructions TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE payment_slips (
  id TEXT PRIMARY KEY,
  period_id TEXT NOT NULL,
  house_no TEXT NOT NULL,
  amount REAL NOT NULL,
  slip_image_key TEXT,
  slip_data TEXT,
  line_user_id TEXT,
  line_display_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (period_id) REFERENCES payment_periods(id)
);

CREATE INDEX idx_payment_periods_dates ON payment_periods(upload_start, upload_end, active);
CREATE INDEX idx_payment_slips_period ON payment_slips(period_id, status);
