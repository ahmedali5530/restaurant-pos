-- Table reservations for dine-in bookings.

DEFINE TABLE IF NOT EXISTS reservation TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS customer ON reservation TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS name ON reservation TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS phone ON reservation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS party_size ON reservation TYPE int PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS starts_at ON reservation TYPE datetime PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS duration_minutes ON reservation TYPE int DEFAULT 90 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS table ON reservation TYPE none | record<floor_table> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS status ON reservation TYPE string DEFAULT 'pending' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS source ON reservation TYPE string DEFAULT 'staff' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS notes ON reservation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON reservation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS updated_at ON reservation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS reservation_starts_at ON reservation FIELDS starts_at;
DEFINE INDEX IF NOT EXISTS reservation_status ON reservation FIELDS status;
