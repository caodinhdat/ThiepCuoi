CREATE TABLE invitation_guests (
 slug TEXT NOT NULL REFERENCES invitations(slug) ON DELETE CASCADE,
 id TEXT NOT NULL,
 name TEXT NOT NULL,
 group_name TEXT NOT NULL,
 invited INTEGER NOT NULL DEFAULT 0 CHECK(invited IN (0,1)),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(slug,id)
);
CREATE INDEX invitation_guests_order ON invitation_guests(slug,created_at DESC);
