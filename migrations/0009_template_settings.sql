CREATE TABLE template_settings (
 template_id TEXT PRIMARY KEY CHECK(template_id IN ('lua-son','suong-mai','da-tiec','do-son','giay-hoa','vuon-hoa','dong-co','trang-moc','ban-in')),
 visible INTEGER NOT NULL CHECK(visible IN (0,1)),
 tier TEXT NOT NULL CHECK(tier IN ('free','paid')),
 featured INTEGER NOT NULL CHECK(featured IN (0,1)),
 sort_order INTEGER NOT NULL CHECK(sort_order BETWEEN 0 AND 100),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision BETWEEN 1 AND 2147483647),
 updated_at INTEGER NOT NULL DEFAULT 0,
 updated_by TEXT
);
INSERT INTO template_settings(template_id,visible,tier,featured,sort_order) VALUES
 ('lua-son',1,'free',1,0),('suong-mai',1,'free',1,1),('da-tiec',1,'free',1,2),
 ('do-son',1,'free',0,3),('giay-hoa',1,'free',0,4),('vuon-hoa',1,'free',0,5),
 ('dong-co',1,'free',0,6),('trang-moc',1,'free',0,7),('ban-in',1,'free',0,8);
