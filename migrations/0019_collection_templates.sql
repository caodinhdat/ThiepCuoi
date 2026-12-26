-- Expand the renderer-ID allowlist, preserving every existing admin policy and revision.
-- No foreign keys point at template_settings; old draft/snapshot IDs remain stable.
CREATE TABLE template_settings_v31 (
 template_id TEXT PRIMARY KEY CHECK(template_id IN ('lua-son','suong-mai','da-tiec','do-son','giay-hoa','vuon-hoa','dong-co','trang-moc','ban-in','bao-hy','buu-thiep','chuyen-minh')),
 visible INTEGER NOT NULL CHECK(visible IN (0,1)),
 tier TEXT NOT NULL CHECK(tier IN ('free','paid')),
 featured INTEGER NOT NULL CHECK(featured IN (0,1)),
 sort_order INTEGER NOT NULL CHECK(sort_order BETWEEN 0 AND 100),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision BETWEEN 1 AND 2147483647),
 updated_at INTEGER NOT NULL DEFAULT 0,
 updated_by TEXT,
 display_name TEXT NOT NULL DEFAULT '' CHECK(length(display_name)<=40),
 display_description TEXT NOT NULL DEFAULT '' CHECK(length(display_description)<=120),
 category TEXT NOT NULL DEFAULT '' CHECK(category IN ('','traditional','romantic','minimal','modern'))
);
INSERT INTO template_settings_v31(template_id,visible,tier,featured,sort_order,revision,updated_at,updated_by,display_name,display_description,category)
 SELECT template_id,visible,tier,featured,sort_order,revision,updated_at,updated_by,display_name,display_description,category FROM template_settings;
INSERT INTO template_settings_v31(template_id,visible,tier,featured,sort_order) VALUES
 ('bao-hy',1,'free',0,9),('buu-thiep',1,'free',0,10),('chuyen-minh',1,'free',0,11);
DROP TABLE template_settings;
ALTER TABLE template_settings_v31 RENAME TO template_settings;
