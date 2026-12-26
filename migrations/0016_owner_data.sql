-- Archive keeps quota and all private content; a guest snapshot cannot exist while archived.
ALTER TABLE invitations ADD COLUMN archived_at INTEGER CHECK (archived_at IS NULL OR (archived_at>0 AND published_json IS NULL));
CREATE TABLE account_deletion_requests (
  owner_id TEXT PRIMARY KEY REFERENCES creators(id),
  state TEXT NOT NULL CHECK(state IN ('requested','cancelled')),
  revision INTEGER NOT NULL CHECK(revision>=1),
  updated_at INTEGER NOT NULL,
  requested_at INTEGER NOT NULL
);
