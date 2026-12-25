-- Nullable for existing and generic RSVP; deletion revokes the guest link without removing historical responses.
ALTER TABLE responses ADD COLUMN guest_id TEXT;
CREATE UNIQUE INDEX responses_personal_guest ON responses(slug,guest_id);
