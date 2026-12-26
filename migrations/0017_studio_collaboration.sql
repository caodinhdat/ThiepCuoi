-- One explicitly delegated collaborator per wedding; never changes owner_id or exposes a full draft.
CREATE TABLE invitation_collaborations (
  slug TEXT PRIMARY KEY REFERENCES invitations(slug) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES creators(id),
  role TEXT NOT NULL CHECK (role IN ('viewer','editor')),
  state TEXT NOT NULL CHECK (state IN ('pending','active','revoked','declined')),
  token_hash TEXT UNIQUE,
  claim_until INTEGER NOT NULL,
  access_until INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision BETWEEN 1 AND 2147483646),
  updated_at INTEGER NOT NULL,
  CHECK ((state='pending' AND token_hash IS NOT NULL AND length(token_hash)=64 AND access_until=0)
    OR (state<>'pending' AND token_hash IS NULL)),
  CHECK (claim_until>0 AND access_until>=0)
);
CREATE INDEX invitation_collaborations_member ON invitation_collaborations(member_id,state,updated_at DESC);

-- V24 archive removes existing collaborators permanently; restoring the draft requires a fresh invitation.
CREATE TRIGGER collaboration_archive_revoke AFTER UPDATE OF archived_at ON invitations
WHEN NEW.archived_at IS NOT NULL AND OLD.archived_at IS NULL
BEGIN
  UPDATE invitation_collaborations SET state='revoked',token_hash=NULL,access_until=0,revision=revision+1,updated_at=NEW.archived_at
  WHERE slug=NEW.slug AND state IN ('pending','active');
END;
