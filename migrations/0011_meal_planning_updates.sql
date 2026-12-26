ALTER TABLE responses ADD COLUMN source TEXT NOT NULL DEFAULT 'online' CHECK(source IN ('online','phone'));
ALTER TABLE responses ADD COLUMN children INTEGER CHECK(children IS NULL OR (children BETWEEN 0 AND guests));
ALTER TABLE invitations ADD COLUMN previous_schedule_json TEXT;
ALTER TABLE invitations ADD COLUMN schedule_changed_at INTEGER;
