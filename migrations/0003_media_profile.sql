CREATE TABLE creator_profiles (
 owner_id TEXT PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
 display_name TEXT NOT NULL,
 workspace_name TEXT NOT NULL,
 workspace_type TEXT NOT NULL CHECK(workspace_type IN ('couple','studio'))
);
CREATE TABLE invitation_media (
 slug TEXT NOT NULL REFERENCES invitations(slug) ON DELETE CASCADE,
 id TEXT NOT NULL,
 owner_id TEXT NOT NULL REFERENCES creators(id),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 307200),
 width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 1600),
 height INTEGER NOT NULL CHECK(height BETWEEN 1 AND 1600),
 state TEXT NOT NULL CHECK(state IN ('pending','ready','deleting')),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(slug,id)
);
CREATE INDEX invitation_media_owner ON invitation_media(owner_id);
CREATE TABLE media_daily (
 owner_id TEXT NOT NULL REFERENCES creators(id),
 day TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(owner_id,day)
);
CREATE INDEX media_daily_day ON media_daily(day);
CREATE TRIGGER media_count_attempt AFTER INSERT ON invitation_media BEGIN
 INSERT INTO media_daily(owner_id,day,attempts) VALUES(NEW.owner_id,strftime('%Y-%m-%d',NEW.created_at/1000,'unixepoch'),1)
 ON CONFLICT(owner_id,day) DO UPDATE SET attempts=attempts+1;
END;
