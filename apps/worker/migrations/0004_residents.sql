-- Resident registration: houses + LINE members (นิติอนุมัติ)

CREATE TABLE houses (
  id TEXT PRIMARY KEY,
  house_no TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE house_members (
  id TEXT PRIMARY KEY,
  house_id TEXT NOT NULL,
  line_user_id TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  resident_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (house_id) REFERENCES houses(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE INDEX idx_house_members_status ON house_members(status, created_at DESC);
CREATE INDEX idx_house_members_house ON house_members(house_id, status);
