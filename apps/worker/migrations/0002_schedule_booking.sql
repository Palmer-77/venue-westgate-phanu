-- Schedule-based booking: weekly rules + date blocks (replaces daily slots)

ALTER TABLE facilities ADD COLUMN capacity INTEGER NOT NULL DEFAULT 1;

CREATE TABLE facility_schedule_rules (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE TABLE facility_blocks (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  block_date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE TABLE bookings_new (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  slot_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  house_no TEXT NOT NULL,
  line_user_id TEXT,
  line_display_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

INSERT INTO bookings_new (
  id, facility_id, slot_date, start_time, end_time,
  house_no, line_user_id, line_display_name, status, note, created_at, updated_at
)
SELECT
  b.id,
  s.facility_id,
  s.slot_date,
  s.start_time,
  s.end_time,
  b.house_no,
  b.line_user_id,
  b.line_display_name,
  b.status,
  b.note,
  b.created_at,
  b.updated_at
FROM bookings b
JOIN facility_slots s ON s.id = b.slot_id;

DROP TABLE bookings;
ALTER TABLE bookings_new RENAME TO bookings;

DROP TABLE facility_slots;

CREATE INDEX idx_schedule_rules_facility ON facility_schedule_rules(facility_id, day_of_week);
CREATE INDEX idx_facility_blocks_date ON facility_blocks(facility_id, block_date);
CREATE INDEX idx_bookings_facility_date ON bookings(facility_id, slot_date, status);
