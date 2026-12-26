CREATE TABLE family_weddings (
  groom_slug TEXT PRIMARY KEY REFERENCES invitations(slug),
  bride_slug TEXT NOT NULL UNIQUE REFERENCES invitations(slug),
  owner_id TEXT NOT NULL REFERENCES creators(id),
  created_at INTEGER NOT NULL,
  CHECK (groom_slug <> bride_slug)
);
CREATE INDEX family_weddings_owner ON family_weddings(owner_id);
CREATE TABLE invitation_reviews (
  slug TEXT NOT NULL REFERENCES invitations(slug),
  family_side TEXT NOT NULL CHECK (family_side IN ('groom','bride')),
  token_hash TEXT NOT NULL UNIQUE CHECK (length(token_hash)=64),
  revision INTEGER NOT NULL CHECK (revision>=1),
  expires_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0,1)),
  decision TEXT CHECK (decision IN ('approve','changes')),
  notes_json TEXT NOT NULL DEFAULT '{}',
  replied_at INTEGER,
  PRIMARY KEY(slug,family_side)
);
