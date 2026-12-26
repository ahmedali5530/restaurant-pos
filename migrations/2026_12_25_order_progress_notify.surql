-- Channel-agnostic customer order-progress targets and delivery log.
-- Kept off `order` because POS sync UPSERTs the order CONTENT and would drop extra fields.

DEFINE TABLE IF NOT EXISTS order_progress_target TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS order ON order_progress_target TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS channel ON order_progress_target TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS conversation_key ON order_progress_target TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS recipient ON order_progress_target TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON order_progress_target TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS order_progress_target_order_channel ON order_progress_target FIELDS order, channel UNIQUE;
DEFINE INDEX IF NOT EXISTS order_progress_target_created ON order_progress_target FIELDS created_at;

DEFINE TABLE IF NOT EXISTS order_progress_notice TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS order ON order_progress_notice TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS milestone ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS channel ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS recipient ON order_progress_notice TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS body ON order_progress_notice TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS status ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS error ON order_progress_notice TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON order_progress_notice TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS updated_at ON order_progress_notice TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS order_progress_notice_unique ON order_progress_notice FIELDS order, milestone, channel UNIQUE;
DEFINE INDEX IF NOT EXISTS order_progress_notice_order ON order_progress_notice FIELDS order;
