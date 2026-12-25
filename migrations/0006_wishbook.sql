-- Existing wishes remain private. Only new guest opt-in can enable moderation.
ALTER TABLE responses ADD COLUMN wish_consent INTEGER NOT NULL DEFAULT 0 CHECK(wish_consent IN (0,1));
ALTER TABLE responses ADD COLUMN wish_approved INTEGER NOT NULL DEFAULT 0 CHECK(wish_approved IN (0,1) AND wish_approved<=wish_consent);
ALTER TABLE responses ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1);
ALTER TABLE responses ADD COLUMN corrected_at INTEGER;
ALTER TABLE responses ADD COLUMN original_attendance TEXT CHECK(original_attendance IN ('yes','no'));
ALTER TABLE responses ADD COLUMN original_guests INTEGER CHECK(original_guests BETWEEN 0 AND 5);
CREATE INDEX responses_wishbook ON responses(slug,wish_consent,wish_approved,created_at DESC,request_id);
