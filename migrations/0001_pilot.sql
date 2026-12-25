PRAGMA foreign_keys = ON;
CREATE TABLE creators (
  id TEXT PRIMARY KEY,
  access_hash TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1))
);
CREATE TABLE invitations (
  slug TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES creators(id),
  draft_json TEXT NOT NULL,
  published_json TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  response_count INTEGER NOT NULL DEFAULT 0 CHECK(response_count BETWEEN 0 AND 500),
  updated_at INTEGER NOT NULL
);
CREATE INDEX invitations_owner ON invitations(owner_id,updated_at DESC);
CREATE TABLE responses (
  slug TEXT NOT NULL REFERENCES invitations(slug),
  request_id TEXT NOT NULL,
  name TEXT NOT NULL,
  attendance TEXT NOT NULL CHECK(attendance IN ('yes','no')),
  guests INTEGER NOT NULL CHECK(guests BETWEEN 0 AND 5),
  wish TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(slug,request_id)
);
CREATE INDEX responses_recent ON responses(slug,created_at DESC,request_id);
CREATE TRIGGER response_added AFTER INSERT ON responses
BEGIN
  UPDATE invitations SET response_count=response_count+1 WHERE slug=NEW.slug;
END;
