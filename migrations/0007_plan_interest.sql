CREATE TABLE creator_plan_interest (
 owner_id TEXT PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
 plan TEXT NOT NULL CHECK(plan IN ('free','couple','studio')),
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 20 AND (plan <> 'free' OR quantity = 1)),
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 2147483647),
 updated_at INTEGER NOT NULL
);
