-- Loyalty program, customer groups, points ledger, Points tender conversion,
-- QR feedback forms, and opt-in campaigns.

DEFINE FIELD IF NOT EXISTS card_number ON customer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD OVERWRITE groups ON customer TYPE array<record<customer_group>> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS groups.* ON customer TYPE record<customer_group> PERMISSIONS FULL;
UPDATE customer SET groups = [] WHERE groups = NONE OR groups = NULL;
DEFINE FIELD IF NOT EXISTS marketing_opt_in ON customer TYPE none | bool | null PERMISSIONS FULL;
UPDATE customer SET card_number = string::concat('LC', <string> record::id(id))
  WHERE card_number = NONE OR card_number = NULL OR card_number = '';
DEFINE INDEX IF NOT EXISTS customer_card_number ON customer FIELDS card_number UNIQUE;

DEFINE FIELD IF NOT EXISTS points_per_currency_unit ON payment_type TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS min_redeem_points ON payment_type TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS max_redeem_points ON payment_type TYPE none | int | null PERMISSIONS FULL;

DEFINE FIELD IF NOT EXISTS points_spent ON order_payment TYPE none | int | null PERMISSIONS FULL;

DEFINE TABLE IF NOT EXISTS loyalty_program TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS name ON loyalty_program TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS earn_points_per_currency ON loyalty_program TYPE float DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS min_redeem_points ON loyalty_program TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS card_prefix ON loyalty_program TYPE string DEFAULT 'LC' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS google_review_url ON loyalty_program TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS is_active ON loyalty_program TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS updated_at ON loyalty_program TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

DEFINE TABLE IF NOT EXISTS customer_group TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS name ON customer_group TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS slug ON customer_group TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON customer_group TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS customer_group_slug ON customer_group FIELDS slug UNIQUE;

DEFINE TABLE IF NOT EXISTS loyalty_transaction TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS customer ON loyalty_transaction TYPE record<customer> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS type ON loyalty_transaction TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS points ON loyalty_transaction TYPE int PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS balance_after ON loyalty_transaction TYPE int PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS order ON loyalty_transaction TYPE none | record<order> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS payment ON loyalty_transaction TYPE none | record<order_payment> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS amount ON loyalty_transaction TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS description ON loyalty_transaction TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON loyalty_transaction TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_by ON loyalty_transaction TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS loyalty_txn_customer ON loyalty_transaction FIELDS customer;
DEFINE INDEX IF NOT EXISTS loyalty_txn_order ON loyalty_transaction FIELDS order;
DEFINE INDEX IF NOT EXISTS loyalty_txn_created ON loyalty_transaction FIELDS created_at;

DEFINE TABLE IF NOT EXISTS feedback_form TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS name ON feedback_form TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS token ON feedback_form TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS enabled ON feedback_form TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD OVERWRITE fields ON feedback_form TYPE array DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD OVERWRITE fields.* ON feedback_form TYPE object FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS thank_you ON feedback_form TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS google_review_url ON feedback_form TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS ask_table ON feedback_form TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS print_on_receipt ON feedback_form TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON feedback_form TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS updated_at ON feedback_form TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS feedback_form_token ON feedback_form FIELDS token UNIQUE;

DEFINE TABLE IF NOT EXISTS feedback_response TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS form ON feedback_response TYPE record<feedback_form> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE answers ON feedback_response TYPE object FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS rating ON feedback_response TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS table_number ON feedback_response TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON feedback_response TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS feedback_response_form ON feedback_response FIELDS form;
DEFINE INDEX IF NOT EXISTS feedback_response_created ON feedback_response FIELDS created_at;

DEFINE TABLE IF NOT EXISTS loyalty_campaign TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS name ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS group ON loyalty_campaign TYPE none | record<customer_group> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS channel ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS body ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS subject ON loyalty_campaign TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS whatsapp_template ON loyalty_campaign TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS status ON loyalty_campaign TYPE string DEFAULT 'draft' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS sent_count ON loyalty_campaign TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS failed_count ON loyalty_campaign TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON loyalty_campaign TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS sent_at ON loyalty_campaign TYPE none | datetime | null PERMISSIONS FULL;

DEFINE TABLE IF NOT EXISTS loyalty_campaign_recipient TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS campaign ON loyalty_campaign_recipient TYPE record<loyalty_campaign> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS customer ON loyalty_campaign_recipient TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS destination ON loyalty_campaign_recipient TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS status ON loyalty_campaign_recipient TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS error ON loyalty_campaign_recipient TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS sent_at ON loyalty_campaign_recipient TYPE none | datetime | null PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS loyalty_campaign_recipient_campaign ON loyalty_campaign_recipient FIELDS campaign;

UPSERT loyalty_program:default SET
  name = 'Loyalty',
  earn_points_per_currency = 1,
  min_redeem_points = 0,
  card_prefix = 'LC',
  is_active = true,
  updated_at = time::now();
