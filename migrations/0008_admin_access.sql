ALTER TABLE creators ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin'));
ALTER TABLE creators ADD COLUMN paid_plan TEXT NOT NULL DEFAULT 'free' CHECK(paid_plan IN ('free','couple','studio'));
ALTER TABLE creators ADD COLUMN paid_until INTEGER NOT NULL DEFAULT 0 CHECK(paid_until>=0);
ALTER TABLE creators ADD COLUMN access_revision INTEGER NOT NULL DEFAULT 1 CHECK(access_revision BETWEEN 1 AND 2147483647);
ALTER TABLE creators ADD COLUMN access_updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE creators ADD COLUMN access_updated_by TEXT;
CREATE TABLE product_settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 couple_price INTEGER NOT NULL CHECK(couple_price BETWEEN 1000 AND 5000000),
 studio_price INTEGER NOT NULL CHECK(studio_price BETWEEN 1000 AND 5000000),
 accept_interest INTEGER NOT NULL CHECK(accept_interest IN (0,1)),
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 2147483647),
 updated_at INTEGER NOT NULL,
 updated_by TEXT
);
INSERT INTO product_settings(id,couple_price,studio_price,accept_interest,revision,updated_at) VALUES(1,149000,399000,1,1,0);
