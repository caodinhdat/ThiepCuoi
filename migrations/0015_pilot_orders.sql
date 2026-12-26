-- Deliberately a pilot request ledger, not a money transaction table.
CREATE TABLE pilot_orders (
 id TEXT NOT NULL,
 owner_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
 plan TEXT NOT NULL CHECK(plan IN ('couple','studio')),
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 20),
 unit_price INTEGER NOT NULL CHECK(unit_price BETWEEN 1000 AND 5000000),
 packages INTEGER NOT NULL CHECK(packages=CASE WHEN plan='studio' THEN (quantity+4)/5 ELSE quantity END),
 total INTEGER NOT NULL CHECK(total=unit_price*packages),
 settings_revision INTEGER NOT NULL CHECK(settings_revision BETWEEN 1 AND 2147483647),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','cancelled')),
 created_at INTEGER NOT NULL,
 resolved_at INTEGER,
 resolved_by TEXT,
 PRIMARY KEY(owner_id,id),
 CHECK((status='pending' AND resolved_at IS NULL AND resolved_by IS NULL)
    OR (status<>'pending' AND resolved_at>=created_at AND resolved_at IS NOT NULL AND resolved_by IS NOT NULL))
);
CREATE UNIQUE INDEX pilot_orders_single_pending ON pilot_orders(owner_id) WHERE status='pending';
CREATE INDEX pilot_orders_recent ON pilot_orders(owner_id,created_at DESC,id);
CREATE INDEX pilot_orders_admin ON pilot_orders(status,created_at DESC,owner_id,id);
-- Each request has exactly one terminal event at most. No mutating old snapshots or outcomes.
CREATE TRIGGER pilot_orders_terminal_only BEFORE UPDATE ON pilot_orders
WHEN OLD.status<>'pending' OR NEW.status='pending'
 OR NEW.owner_id<>OLD.owner_id OR NEW.id<>OLD.id OR NEW.plan<>OLD.plan
 OR NEW.quantity<>OLD.quantity OR NEW.unit_price<>OLD.unit_price
 OR NEW.packages<>OLD.packages OR NEW.total<>OLD.total
 OR NEW.settings_revision<>OLD.settings_revision OR NEW.created_at<>OLD.created_at
BEGIN
 SELECT RAISE(ABORT,'immutable pilot order');
END;
