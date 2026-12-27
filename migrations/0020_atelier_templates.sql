-- Expand the renderer-ID allowlist, preserving every existing admin policy and revision.
-- No foreign keys point at template_settings; old draft/snapshot IDs remain stable.
CREATE TABLE template_settings_v41 (
 template_id TEXT PRIMARY KEY CHECK(template_id IN ('lua-son','suong-mai','da-tiec','do-son','giay-hoa','vuon-hoa','dong-co','trang-moc','ban-in','bao-hy','buu-thiep','chuyen-minh','hy-phuc','lien-vu','nep-xua','phuong-cat','dao-phai','cam-tu','oai-huong','mua-nang','lam-ngoc','vang-nguyet','hong-sa','trang-su','kinh-anh','ve-hen','thu-tay','bien-hen','rung-mo','may-mong')),
 visible INTEGER NOT NULL CHECK(visible IN (0,1)),
 tier TEXT NOT NULL CHECK(tier IN ('free','paid')),
 featured INTEGER NOT NULL CHECK(featured IN (0,1)),
 sort_order INTEGER NOT NULL CHECK(sort_order BETWEEN 0 AND 100),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision BETWEEN 1 AND 2147483647),
 updated_at INTEGER NOT NULL DEFAULT 0,
 updated_by TEXT,
 display_name TEXT NOT NULL DEFAULT '' CHECK(length(display_name)<=40),
 display_description TEXT NOT NULL DEFAULT '' CHECK(length(display_description)<=120),
 category TEXT NOT NULL DEFAULT '' CHECK(category IN ('','traditional','romantic','minimal','modern','luxury','nature','illustration'))
);
INSERT INTO template_settings_v41(template_id,visible,tier,featured,sort_order,revision,updated_at,updated_by,display_name,display_description,category)
 SELECT template_id,visible,tier,featured,sort_order,revision,updated_at,updated_by,display_name,display_description,category FROM template_settings;
INSERT INTO template_settings_v41(template_id,visible,tier,featured,sort_order) VALUES
('hy-phuc',1,'free',0,12),
 ('lien-vu',1,'free',0,13),
 ('nep-xua',1,'free',0,14),
 ('phuong-cat',1,'free',0,15),
 ('dao-phai',1,'free',0,16),
 ('cam-tu',1,'free',0,17),
 ('oai-huong',1,'free',0,18),
 ('mua-nang',1,'free',0,19),
 ('lam-ngoc',1,'free',0,20),
 ('vang-nguyet',1,'free',0,21),
 ('hong-sa',1,'free',0,22),
 ('trang-su',1,'free',0,23),
 ('kinh-anh',1,'free',0,24),
 ('ve-hen',1,'free',0,25),
 ('thu-tay',1,'free',0,26),
 ('bien-hen',1,'free',0,27),
 ('rung-mo',1,'free',0,28),
 ('may-mong',1,'free',0,29);
DROP TABLE template_settings;
ALTER TABLE template_settings_v41 RENAME TO template_settings;
