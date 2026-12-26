CREATE TABLE IF NOT EXISTS invitation_studio_projects (
 slug TEXT PRIMARY KEY REFERENCES invitations(slug) ON DELETE CASCADE,
 workflow TEXT NOT NULL DEFAULT 'new' CHECK(workflow IN ('new','reviewing','ready','delivered')),
 private_note TEXT NOT NULL DEFAULT '' CHECK(length(private_note)<=500),
 public_brand TEXT NOT NULL DEFAULT '' CHECK(length(public_brand)<=70),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1 AND revision<2147483647),
 updated_at INTEGER NOT NULL
);
