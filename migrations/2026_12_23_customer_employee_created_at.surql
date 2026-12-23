-- Timestamps so the automation worker can detect new customers and employees.
-- Existing customer rows can have tags = NONE, so loosen the fields, repair, then restore.

DEFINE FIELD OVERWRITE created_at ON customer TYPE option<datetime> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE created_at ON employee TYPE option<datetime> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE tags ON customer TYPE option<array<string>|null> DEFAULT [] PERMISSIONS FULL;

UPDATE customer SET tags = [] WHERE tags = NONE;
UPDATE customer SET created_at = <datetime>'2020-01-01T00:00:00.000Z' WHERE created_at = NONE;
UPDATE employee SET created_at = <datetime>'2020-01-01T00:00:00.000Z' WHERE created_at = NONE;

DEFINE FIELD OVERWRITE tags ON customer TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD OVERWRITE created_at ON customer TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD OVERWRITE created_at ON employee TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
