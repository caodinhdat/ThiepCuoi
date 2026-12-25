-- Google subject is stable; nullable permits existing access-code creators.
-- Do not link by email or retain OAuth tokens.
ALTER TABLE creators ADD COLUMN google_sub TEXT;
CREATE UNIQUE INDEX creators_google_sub ON creators(google_sub);
CREATE TABLE oauth_state_used (
 state_hash TEXT PRIMARY KEY,
 expires_at INTEGER NOT NULL
);
CREATE INDEX oauth_state_expires ON oauth_state_used(expires_at);
