-- Old self-contained signed cookies cannot be accepted after this migration.
CREATE TABLE creator_sessions (
  nonce_hash TEXT PRIMARY KEY CHECK(length(nonce_hash)=64),
  owner_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK(expires_at=created_at+28800)
);
CREATE INDEX creator_sessions_owner_recent ON creator_sessions(owner_id,created_at DESC);
-- Keep the ten newest sessions per creator, atomically with the new insert.
CREATE TRIGGER creator_sessions_cap AFTER INSERT ON creator_sessions BEGIN
  DELETE FROM creator_sessions WHERE owner_id=NEW.owner_id AND
    (expires_at<=NEW.created_at OR nonce_hash IN
    (SELECT nonce_hash FROM creator_sessions WHERE owner_id=NEW.owner_id
      ORDER BY rowid DESC LIMIT -1 OFFSET 10));
END;
-- Disabling an account must invalidate sessions even if the account is later re-enabled.
CREATE TRIGGER creator_sessions_disabled AFTER UPDATE OF enabled ON creators WHEN NEW.enabled=0 AND OLD.enabled<>0 BEGIN
  DELETE FROM creator_sessions WHERE owner_id=NEW.id;
END;
-- App entitlement changes only. IDs are pseudonymous, no credentials/customer data.
CREATE TABLE privilege_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT NOT NULL CHECK(length(actor_id)=22),
  target_id TEXT NOT NULL CHECK(length(target_id)=22),
  revision INTEGER NOT NULL,
  old_plan TEXT NOT NULL CHECK(old_plan IN ('free','couple','studio')),
  new_plan TEXT NOT NULL CHECK(new_plan IN ('free','couple','studio')),
  old_until INTEGER NOT NULL,
  new_until INTEGER NOT NULL,
  changed_at INTEGER NOT NULL,
  UNIQUE(target_id,revision)
);
-- Bounded append-only history. Do not silently drop events; require operator maintenance at cap.
CREATE TRIGGER privilege_audit_insert AFTER UPDATE OF access_revision ON creators WHEN NEW.access_revision<>OLD.access_revision BEGIN
  SELECT CASE WHEN (SELECT COUNT(*) FROM privilege_audit)>=2000 THEN RAISE(ABORT,'Privilege audit at capacity') END;
  INSERT INTO privilege_audit(actor_id,target_id,revision,old_plan,new_plan,old_until,new_until,changed_at)
    VALUES(NEW.access_updated_by,NEW.id,NEW.access_revision,OLD.paid_plan,NEW.paid_plan,OLD.paid_until,NEW.paid_until,NEW.access_updated_at);
END;
