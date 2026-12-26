-- Catalog labels are presentation metadata only. Invitation snapshots keep their stable template IDs.
ALTER TABLE template_settings ADD COLUMN display_name TEXT NOT NULL DEFAULT '' CHECK(length(display_name)<=40);
ALTER TABLE template_settings ADD COLUMN display_description TEXT NOT NULL DEFAULT '' CHECK(length(display_description)<=120);
ALTER TABLE template_settings ADD COLUMN category TEXT NOT NULL DEFAULT '' CHECK(category IN ('','traditional','romantic','minimal','modern'));
