CREATE TABLE invitation_memory (
 slug TEXT PRIMARY KEY REFERENCES invitations(slug) ON DELETE CASCADE,
 enabled INTEGER NOT NULL CHECK(enabled IN(0,1)),
 allow_upload INTEGER NOT NULL CHECK(allow_upload IN(0,1)),
 revision INTEGER NOT NULL DEFAULT 1,
 CHECK(enabled=1 OR allow_upload=0)
);
CREATE TABLE memory_photos (
 slug TEXT NOT NULL REFERENCES invitations(slug) ON DELETE CASCADE,
 id TEXT NOT NULL,
 owner_id TEXT NOT NULL REFERENCES creators(id),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 307200),
 width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 1600),
 height INTEGER NOT NULL CHECK(height BETWEEN 1 AND 1600),
 state TEXT NOT NULL CHECK(state IN('uploading','pending','approved','deleting')),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(slug,id)
);
CREATE INDEX memory_photo_owner ON memory_photos(owner_id);
CREATE TRIGGER memory_count_attempt AFTER INSERT ON memory_photos BEGIN
 INSERT INTO media_daily(owner_id,day,attempts) VALUES(NEW.owner_id,strftime('%Y-%m-%d',NEW.created_at/1000,'unixepoch'),1)
 ON CONFLICT(owner_id,day) DO UPDATE SET attempts=attempts+1;
END;
