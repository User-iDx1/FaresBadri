CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  contact_key TEXT NOT NULL UNIQUE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  booking_date TEXT NOT NULL,
  booking_time TEXT NOT NULL,
  topics_json TEXT NOT NULL,
  meeting_method TEXT NOT NULL,
  budget TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'confirmed', 'completed', 'cancelled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS one_confirmed_booking_per_slot
  ON bookings (booking_date, booking_time)
  WHERE status = 'confirmed';

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'whatsapp'
    CHECK (channel IN ('whatsapp')),
  language TEXT NOT NULL DEFAULT 'ar'
    CHECK (language IN ('ar', 'en')),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent')),
  sent_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  icon TEXT NOT NULL DEFAULT '◈',
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  summary_en TEXT NOT NULL DEFAULT '',
  summary_ar TEXT NOT NULL DEFAULT '',
  deliverables_en TEXT NOT NULL DEFAULT '',
  deliverables_ar TEXT NOT NULL DEFAULT '',
  audience_en TEXT NOT NULL DEFAULT '',
  audience_ar TEXT NOT NULL DEFAULT '',
  price_en TEXT NOT NULL DEFAULT '',
  price_ar TEXT NOT NULL DEFAULT '',
  price_note_en TEXT NOT NULL DEFAULT '',
  price_note_ar TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  description_ar TEXT NOT NULL DEFAULT '',
  features TEXT NOT NULL DEFAULT '',
  features_ar TEXT NOT NULL DEFAULT '',
  tools TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS bookings_date_idx ON bookings (booking_date, booking_time);
CREATE INDEX IF NOT EXISTS bookings_person_idx ON bookings (person_id);
CREATE INDEX IF NOT EXISTS notifications_status_idx ON notifications (status, created_at);
CREATE INDEX IF NOT EXISTS activity_created_idx ON activity (created_at DESC);
