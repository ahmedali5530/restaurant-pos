-- ------------------------------
-- OPTION
-- ------------------------------

OPTION IMPORT;

-- ------------------------------
-- TABLE: _schema_migration
-- ------------------------------

DEFINE TABLE _schema_migration TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD applied_at ON _schema_migration TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD name ON _schema_migration TYPE string PERMISSIONS FULL;
DEFINE FIELD note ON _schema_migration TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX _schema_migration_name ON _schema_migration FIELDS name UNIQUE;


-- ------------------------------
-- TABLE: account
-- ------------------------------

DEFINE TABLE account TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD account_type ON account TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD code ON account TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON account TYPE none | datetime | null VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD group ON account TYPE none | record<account_group> | null PERMISSIONS FULL;
DEFINE FIELD is_active ON account TYPE none | bool | null DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON account TYPE string PERMISSIONS FULL;
DEFINE FIELD normal_balance ON account TYPE string PERMISSIONS FULL;
DEFINE FIELD notes ON account TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD parent ON account TYPE none | record<account> | null PERMISSIONS FULL;
DEFINE FIELD updated_at ON account TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX account_code_store_unique ON account FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: account_group
-- ------------------------------

DEFINE TABLE account_group TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD code ON account_group TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON account_group TYPE none | datetime | null VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD head_type ON account_group TYPE string PERMISSIONS FULL;
DEFINE FIELD is_active ON account_group TYPE none | bool | null DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON account_group TYPE string PERMISSIONS FULL;
DEFINE FIELD normal_balance ON account_group TYPE string PERMISSIONS FULL;
DEFINE FIELD notes ON account_group TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD updated_at ON account_group TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX account_group_code_store_unique ON account_group FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: account_journal_entry
-- ------------------------------

DEFINE TABLE account_journal_entry TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON account_journal_entry TYPE none | datetime | null VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON account_journal_entry TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD date ON account_journal_entry TYPE datetime PERMISSIONS FULL;
DEFINE FIELD documents ON account_journal_entry TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON account_journal_entry TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD entry_number ON account_journal_entry TYPE int PERMISSIONS FULL;
DEFINE FIELD generated_at ON account_journal_entry TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD generated_by ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD idempotency_key ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD integration_provider_id ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD journal_template_id ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD lines ON account_journal_entry TYPE none | array<record<account_journal_line>> | null PERMISSIONS FULL;
DEFINE FIELD lines.* ON account_journal_entry TYPE record<account_journal_line> PERMISSIONS FULL;
DEFINE FIELD memo ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD origin_event ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD origin_module ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD origin_record_id ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD posting_rule_id ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD source_id ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD source_module ON account_journal_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON account_journal_entry TYPE string DEFAULT 'draft' ASSERT $value INSIDE ['draft', 'posted', 'reversed'] PERMISSIONS FULL;
DEFINE FIELD updated_at ON account_journal_entry TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX account_journal_entry_idempotency_key ON account_journal_entry FIELDS idempotency_key;
DEFINE INDEX account_journal_entry_number_store_unique ON account_journal_entry FIELDS entry_number UNIQUE;
DEFINE INDEX aje_date ON account_journal_entry FIELDS date;
DEFINE INDEX aje_status_date ON account_journal_entry FIELDS status, date;

DEFINE EVENT audit_journal_entry_update ON account_journal_entry WHEN $event == 'CREATE' OR $event == 'UPDATE' OR $event == 'DELETE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: type::string($event), table_name: 'account_journal_entry', record_id: type::string(IF $event == 'DELETE' { $before.id } ELSE { $after.id }), changed_fields: (IF $event == 'DELETE' { [] } ELSE { object::keys($after) ?? [] }), source: 'surreal-event' } };

-- ------------------------------
-- TABLE: account_journal_line
-- ------------------------------

DEFINE TABLE account_journal_line TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD account ON account_journal_line TYPE record<account> PERMISSIONS FULL;
DEFINE FIELD created_at ON account_journal_line TYPE none | datetime | null VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD credit ON account_journal_line TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD debit ON account_journal_line TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD description ON account_journal_line TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD entry ON account_journal_line TYPE record<account_journal_entry> PERMISSIONS FULL;

DEFINE INDEX ajl_account ON account_journal_line FIELDS account;
DEFINE INDEX ajl_entry ON account_journal_line FIELDS entry;


-- ------------------------------
-- TABLE: audit_log
-- ------------------------------

DEFINE TABLE audit_log TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD action ON audit_log TYPE string PERMISSIONS FULL;
DEFINE FIELD actor_id ON audit_log TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD actor_login ON audit_log TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD actor_roles ON audit_log TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD actor_roles.* ON audit_log TYPE string PERMISSIONS FULL;
DEFINE FIELD changed_fields ON audit_log TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD changed_fields.* ON audit_log TYPE string PERMISSIONS FULL;
DEFINE FIELD occurred_at ON audit_log TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD record_id ON audit_log TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD source ON audit_log TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD table_name ON audit_log TYPE string PERMISSIONS FULL;

DEFINE INDEX audit_log_actor_id ON audit_log FIELDS actor_id;
DEFINE INDEX audit_log_occurred_at ON audit_log FIELDS occurred_at;
DEFINE INDEX audit_log_record_id ON audit_log FIELDS record_id;
DEFINE INDEX audit_log_table_action ON audit_log FIELDS table_name, action;


-- ------------------------------
-- TABLE: auth_permission
-- ------------------------------

DEFINE TABLE auth_permission TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: buffet_consumption_log
-- ------------------------------

DEFINE TABLE buffet_consumption_log TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD guest_consumption ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD item ON buffet_consumption_log TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD leftover_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD posted_to_ledger ON buffet_consumption_log TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD produced_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD session ON buffet_consumption_log TYPE record<buffet_session> PERMISSIONS FULL;
DEFINE FIELD staff_meal_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD theoretical_guest_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD total_consumed ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD total_food_cost ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD unit_food_cost ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD variance_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD waste_qty ON buffet_consumption_log TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX bcl_session_item ON buffet_consumption_log FIELDS session, item UNIQUE;


-- ------------------------------
-- TABLE: buffet_guest_count
-- ------------------------------

DEFINE TABLE buffet_guest_count TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD count_type ON buffet_guest_count TYPE string ASSERT $value INSIDE ['expected', 'actual', 'checkpoint'] PERMISSIONS FULL;
DEFINE FIELD guest_count ON buffet_guest_count TYPE int PERMISSIONS FULL;
DEFINE FIELD recorded_at ON buffet_guest_count TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD recorded_by ON buffet_guest_count TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD session ON buffet_guest_count TYPE record<buffet_session> PERMISSIONS FULL;

DEFINE INDEX bgc_session ON buffet_guest_count FIELDS session;


-- ------------------------------
-- TABLE: buffet_menu
-- ------------------------------

DEFINE TABLE buffet_menu TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON buffet_menu TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON buffet_menu TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON buffet_menu TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD is_active ON buffet_menu TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON buffet_menu TYPE string PERMISSIONS FULL;
DEFINE FIELD notes ON buffet_menu TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD session_type ON buffet_menu TYPE string DEFAULT 'lunch' ASSERT $value INSIDE ['breakfast', 'lunch', 'dinner'] PERMISSIONS FULL;

DEFINE INDEX bm_active ON buffet_menu FIELDS is_active;


-- ------------------------------
-- TABLE: buffet_menu_item
-- ------------------------------

DEFINE TABLE buffet_menu_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD menu ON buffet_menu_item TYPE record<buffet_menu> PERMISSIONS FULL;
DEFINE FIELD per_guest_qty ON buffet_menu_item TYPE float DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD recipe ON buffet_menu_item TYPE record<recipe> PERMISSIONS FULL;
DEFINE FIELD sort_order ON buffet_menu_item TYPE int DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX bmi_menu ON buffet_menu_item FIELDS menu;


-- ------------------------------
-- TABLE: buffet_production_batch
-- ------------------------------

DEFINE TABLE buffet_production_batch TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD menu_item ON buffet_production_batch TYPE record<buffet_menu_item> PERMISSIONS FULL;
DEFINE FIELD planned_qty ON buffet_production_batch TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD production_batch ON buffet_production_batch TYPE none | record<production_batch> | null PERMISSIONS FULL;
DEFINE FIELD session ON buffet_production_batch TYPE record<buffet_session> PERMISSIONS FULL;
DEFINE FIELD status ON buffet_production_batch TYPE string DEFAULT 'planned' ASSERT $value INSIDE ['planned', 'completed', 'skipped'] PERMISSIONS FULL;

DEFINE INDEX bpb_session ON buffet_production_batch FIELDS session;


-- ------------------------------
-- TABLE: buffet_session
-- ------------------------------

DEFINE TABLE buffet_session TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD actual_guests ON buffet_session TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD buffet_price ON buffet_session TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD business_date ON buffet_session TYPE string PERMISSIONS FULL;
DEFINE FIELD closed_at ON buffet_session TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD closed_by ON buffet_session TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON buffet_session TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON buffet_session TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD expected_guests ON buffet_session TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD location ON buffet_session TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD menu ON buffet_session TYPE record<buffet_menu> PERMISSIONS FULL;
DEFINE FIELD notes ON buffet_session TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD posted_to_ledger ON buffet_session TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD scheduled_end ON buffet_session TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD scheduled_start ON buffet_session TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD session_number ON buffet_session TYPE string PERMISSIONS FULL;
DEFINE FIELD session_type ON buffet_session TYPE string DEFAULT 'lunch' ASSERT $value INSIDE ['breakfast', 'lunch', 'dinner'] PERMISSIONS FULL;
DEFINE FIELD started_at ON buffet_session TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD status ON buffet_session TYPE string DEFAULT 'draft' ASSERT $value INSIDE ['draft', 'planned', 'in_progress', 'closing', 'closed', 'voided'] PERMISSIONS FULL;
DEFINE FIELD store ON buffet_session TYPE record<inventory_store> PERMISSIONS FULL;

DEFINE INDEX bs_store_date_type ON buffet_session FIELDS store, business_date, session_type;


-- ------------------------------
-- TABLE: buffet_stock_snapshot
-- ------------------------------

DEFINE TABLE buffet_stock_snapshot TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD captured_at ON buffet_stock_snapshot TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD captured_by ON buffet_stock_snapshot TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD item ON buffet_stock_snapshot TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD notes ON buffet_stock_snapshot TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD production_batch ON buffet_stock_snapshot TYPE none | record<production_batch> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON buffet_stock_snapshot TYPE float PERMISSIONS FULL;
DEFINE FIELD session ON buffet_stock_snapshot TYPE record<buffet_session> PERMISSIONS FULL;
DEFINE FIELD snapshot_type ON buffet_stock_snapshot TYPE string ASSERT $value INSIDE ['start', 'end', 'refill'] PERMISSIONS FULL;

DEFINE INDEX bss_session_item_type ON buffet_stock_snapshot FIELDS session, item, snapshot_type UNIQUE;


-- ------------------------------
-- TABLE: buffet_waste_log
-- ------------------------------

DEFINE TABLE buffet_waste_log TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON buffet_waste_log TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON buffet_waste_log TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD item ON buffet_waste_log TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD ledger_waste_item ON buffet_waste_log TYPE none | record<inventory_item_waste_item> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON buffet_waste_log TYPE float PERMISSIONS FULL;
DEFINE FIELD reason ON buffet_waste_log TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD session ON buffet_waste_log TYPE record<buffet_session> PERMISSIONS FULL;

DEFINE INDEX bwl_session_item ON buffet_waste_log FIELDS session, item;


-- ------------------------------
-- TABLE: catalog_branch_override
-- ------------------------------

DEFINE TABLE catalog_branch_override TYPE ANY SCHEMALESS CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD base_id ON catalog_branch_override TYPE string PERMISSIONS FULL;
DEFINE FIELD branch_id ON catalog_branch_override TYPE string PERMISSIONS FULL;
DEFINE FIELD patch ON catalog_branch_override TYPE any PERMISSIONS FULL;
DEFINE FIELD `table` ON catalog_branch_override TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON catalog_branch_override TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD updated_by ON catalog_branch_override TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX catalog_branch_override_branch ON catalog_branch_override FIELDS branch_id;
DEFINE INDEX catalog_branch_override_lookup ON catalog_branch_override FIELDS `table`, base_id, branch_id UNIQUE;


-- ------------------------------
-- TABLE: catalog_release
-- ------------------------------

DEFINE TABLE catalog_release TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD audience ON catalog_release TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD branch_ids ON catalog_release TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD branch_ids.* ON catalog_release TYPE string PERMISSIONS FULL;
DEFINE FIELD note ON catalog_release TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD published_at ON catalog_release TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD published_by ON catalog_release TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD tables ON catalog_release TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD tables.* ON catalog_release TYPE string PERMISSIONS FULL;
DEFINE FIELD version ON catalog_release TYPE int PERMISSIONS FULL;



-- ------------------------------
-- TABLE: category
-- ------------------------------

DEFINE TABLE category TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD background ON category TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD branch_id ON category TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD color ON category TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON category TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON category TYPE string PERMISSIONS FULL;
DEFINE FIELD parent ON category TYPE none | record<category> | null PERMISSIONS FULL;
DEFINE FIELD priority ON category TYPE int PERMISSIONS FULL;
DEFINE FIELD show_in_menu ON category TYPE none | bool | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: cost_center
-- ------------------------------

DEFINE TABLE cost_center TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON cost_center TYPE string PERMISSIONS FULL;
DEFINE FIELD deleted_at ON cost_center TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD description ON cost_center TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD is_active ON cost_center TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON cost_center TYPE string PERMISSIONS FULL;

DEFINE INDEX cc_code ON cost_center FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: coupon
-- ------------------------------

DEFINE TABLE coupon TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD branch_id ON coupon TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD code ON coupon TYPE string ASSERT $value != NONE PERMISSIONS FULL;
DEFINE FIELD coupon_type ON coupon TYPE string DEFAULT order ASSERT $value INSIDE ['order', 'product', 'shipping'] PERMISSIONS FULL;
DEFINE FIELD created_at ON coupon TYPE datetime VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD deleted_at ON coupon TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD description ON coupon TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD discount_type ON coupon TYPE string ASSERT $value INSIDE ['percent', 'fixed'] PERMISSIONS FULL;
DEFINE FIELD discount_value ON coupon TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD end_date ON coupon TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD end_time ON coupon TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD first_order_only ON coupon TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD is_active ON coupon TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD max_discount_amount ON coupon TYPE none | float | null DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD min_order_amount ON coupon TYPE none | float | null DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD priority ON coupon TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD stackable ON coupon TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD start_date ON coupon TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD start_time ON coupon TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD updated_at ON coupon TYPE datetime VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD usage_limit ON coupon TYPE int PERMISSIONS FULL;
DEFINE FIELD usage_limit_per_user ON coupon TYPE int PERMISSIONS FULL;
DEFINE FIELD used_count ON coupon TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD valid_days ON coupon TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD valid_days.* ON coupon TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: coupon_redemption
-- ------------------------------

DEFINE TABLE coupon_redemption TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD coupon ON coupon_redemption TYPE record<coupon> PERMISSIONS FULL;
DEFINE FIELD customer ON coupon_redemption TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD discount_amount ON coupon_redemption TYPE float PERMISSIONS FULL;
DEFINE FIELD order ON coupon_redemption TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD redeemed_at ON coupon_redemption TYPE datetime VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD user ON coupon_redemption TYPE none | record<user> | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: customer
-- ------------------------------

DEFINE TABLE customer TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD address ON customer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD addresses ON customer TYPE none | array<record<customer_address>> | null PERMISSIONS FULL;
DEFINE FIELD addresses.* ON customer TYPE record<customer_address> PERMISSIONS FULL;
DEFINE FIELD email ON customer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD lat ON customer TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD lng ON customer TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD name ON customer TYPE string PERMISSIONS FULL;
DEFINE FIELD number ON customer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD OVERWRITE phone ON customer TYPE none | string | null | int PERMISSIONS FULL;
DEFINE FIELD created_at ON customer TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD points ON customer TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD card_number ON customer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD groups ON customer TYPE array<record<customer_group>> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD groups.* ON customer TYPE record<customer_group> PERMISSIONS FULL;
DEFINE FIELD marketing_opt_in ON customer TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD postal_code ON customer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD secondary_address ON customer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD tags ON customer TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD tags.* ON customer TYPE string PERMISSIONS FULL;
DEFINE INDEX customer_card_number ON customer FIELDS card_number UNIQUE;



-- ------------------------------
-- TABLE: customer_address
-- ------------------------------

DEFINE TABLE customer_address TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD country ON customer_address TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD is_primary ON customer_address TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD lat ON customer_address TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD lng ON customer_address TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD postal_code ON customer_address TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD primary_address ON customer_address TYPE string PERMISSIONS FULL;
DEFINE FIELD region ON customer_address TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD secondary_address ON customer_address TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: day_closing
-- ------------------------------

DEFINE TABLE day_closing TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD batch_totals ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD cash_added ON day_closing TYPE float PERMISSIONS FULL;
DEFINE FIELD cash_withdrawn ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD closed_at ON day_closing TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD closed_by ON day_closing TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD closing_balance ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD created_at ON day_closing TYPE datetime PERMISSIONS FULL;
DEFINE FIELD date_from ON day_closing TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD date_to ON day_closing TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD denominations ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD drawer_float ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD expenses ON day_closing TYPE float PERMISSIONS FULL;
DEFINE FIELD expenses_data ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD net_amount ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD notes ON day_closing TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD opened_by ON day_closing TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD opening_balance ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD payments_data ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD previous_day_balance ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD shift_recap ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD status ON day_closing TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD terminal_cash ON day_closing TYPE any PERMISSIONS FULL;
DEFINE FIELD total_cash ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD total_other_payments ON day_closing TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD variance_reason ON day_closing TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD shift ON day_closing TYPE none | record<shift> | null PERMISSIONS FULL;

DEFINE INDEX dc_created_at ON day_closing FIELDS created_at;
DEFINE INDEX dc_date_from ON day_closing FIELDS date_from;


-- ------------------------------
-- TABLE: department
-- ------------------------------

DEFINE TABLE department TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON department TYPE string PERMISSIONS FULL;
DEFINE FIELD deleted_at ON department TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD description ON department TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD is_active ON department TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON department TYPE string PERMISSIONS FULL;

DEFINE INDEX dept_code ON department FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: discount
-- ------------------------------

DEFINE TABLE discount TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD applicable_floors ON discount TYPE none | array<record<floor>> | null DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD applicable_floors.* ON discount TYPE record<floor> PERMISSIONS FULL;
DEFINE FIELD application_mode ON discount TYPE string DEFAULT 'manual' PERMISSIONS FULL;
DEFINE FIELD branch_id ON discount TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD category ON discount TYPE none | string | null DEFAULT 'manual' PERMISSIONS FULL;
DEFINE FIELD code ON discount TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD conditions ON discount TYPE any PERMISSIONS FULL;
DEFINE FIELD deleted_at ON discount TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD exclusive ON discount TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD is_active ON discount TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD max_cap ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD max_rate ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD max_value ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD min_order_amount ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD min_rate ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD min_value ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD name ON discount TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON discount TYPE int PERMISSIONS FULL;
DEFINE FIELD requires_approval ON discount TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD requires_reason ON discount TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD schedules ON discount TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD scope ON discount TYPE string DEFAULT 'cart' PERMISSIONS FULL;
DEFINE FIELD stack_group ON discount TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD stackable ON discount TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD stackable_with_coupon ON discount TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD stacking_mode ON discount TYPE string DEFAULT 'allow' PERMISSIONS FULL;
DEFINE FIELD targets ON discount TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD tax_treatment ON discount TYPE string DEFAULT 'tax_before_discount' PERMISSIONS FULL;
DEFINE FIELD type ON discount TYPE string PERMISSIONS FULL;
DEFINE FIELD `value` ON discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD value_type ON discount TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX d_active_priority ON discount FIELDS is_active, priority;


-- ------------------------------
-- TABLE: discount_reason
-- ------------------------------

DEFINE TABLE discount_reason TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON discount_reason TYPE string PERMISSIONS FULL;
DEFINE FIELD deleted_at ON discount_reason TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD is_active ON discount_reason TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON discount_reason TYPE string PERMISSIONS FULL;
DEFINE FIELD requires_approval ON discount_reason TYPE bool DEFAULT false PERMISSIONS FULL;

DEFINE INDEX dr_code ON discount_reason FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: document
-- ------------------------------

DEFINE TABLE document TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD content ON document TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD name ON document TYPE string PERMISSIONS FULL;
DEFINE FIELD path ON document TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD size ON document TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD type ON document TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: employee
-- ------------------------------

DEFINE TABLE employee TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD cost_center ON employee TYPE none | record<cost_center> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON employee TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD deleted_at ON employee TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD department ON employee TYPE none | record<department> | null PERMISSIONS FULL;
DEFINE FIELD emergency_contact ON employee TYPE any PERMISSIONS FULL;
DEFINE FIELD employee_number ON employee TYPE string PERMISSIONS FULL;
DEFINE FIELD employment_status ON employee TYPE string DEFAULT 'active' PERMISSIONS FULL;
DEFINE FIELD employment_type ON employee TYPE string DEFAULT 'hourly' PERMISSIONS FULL;
DEFINE FIELD first_name ON employee TYPE string PERMISSIONS FULL;
DEFINE FIELD hire_date ON employee TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD is_rehire ON employee TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD last_name ON employee TYPE string PERMISSIONS FULL;
DEFINE FIELD manager ON employee TYPE none | record<employee> | null PERMISSIONS FULL;
DEFINE FIELD notes ON employee TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD position ON employee TYPE none | record<position> | null PERMISSIONS FULL;
DEFINE FIELD rehire_date ON employee TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD termination_date ON employee TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD user ON employee TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX emp_number ON employee FIELDS employee_number UNIQUE;
DEFINE INDEX emp_status ON employee FIELDS employment_status;
DEFINE INDEX emp_user ON employee FIELDS user;


-- ------------------------------
-- TABLE: employee_assignment_history
-- ------------------------------

DEFINE TABLE employee_assignment_history TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD changed_by ON employee_assignment_history TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cost_center ON employee_assignment_history TYPE none | record<cost_center> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON employee_assignment_history TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD department ON employee_assignment_history TYPE none | record<department> | null PERMISSIONS FULL;
DEFINE FIELD effective_from ON employee_assignment_history TYPE datetime PERMISSIONS FULL;
DEFINE FIELD effective_to ON employee_assignment_history TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD employee ON employee_assignment_history TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD manager ON employee_assignment_history TYPE none | record<employee> | null PERMISSIONS FULL;
DEFINE FIELD position ON employee_assignment_history TYPE none | record<position> | null PERMISSIONS FULL;
DEFINE FIELD reason ON employee_assignment_history TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX eah_employee ON employee_assignment_history FIELDS employee;


-- ------------------------------
-- TABLE: employee_document
-- ------------------------------

DEFINE TABLE employee_document TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD category ON employee_document TYPE string DEFAULT 'other' PERMISSIONS FULL;
DEFINE FIELD document ON employee_document TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD employee ON employee_document TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD expires_at ON employee_document TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD title ON employee_document TYPE string PERMISSIONS FULL;
DEFINE FIELD uploaded_at ON employee_document TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD uploaded_by ON employee_document TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX ed_employee ON employee_document FIELDS employee;


-- ------------------------------
-- TABLE: employee_pay_profile
-- ------------------------------

DEFINE TABLE employee_pay_profile TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD base_rate ON employee_pay_profile TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD break_rules ON employee_pay_profile TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD created_at ON employee_pay_profile TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON employee_pay_profile TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD currency ON employee_pay_profile TYPE string DEFAULT 'USD' PERMISSIONS FULL;
DEFINE FIELD effective_from ON employee_pay_profile TYPE datetime PERMISSIONS FULL;
DEFINE FIELD effective_to ON employee_pay_profile TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD employee ON employee_pay_profile TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD expected_work_days ON employee_pay_profile TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD holiday_policy ON employee_pay_profile TYPE none | record<labor_policy> | null PERMISSIONS FULL;
DEFINE FIELD maximum_hours_per_day ON employee_pay_profile TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD maximum_hours_per_week ON employee_pay_profile TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD night_policy ON employee_pay_profile TYPE none | record<labor_policy> | null PERMISSIONS FULL;
DEFINE FIELD notes ON employee_pay_profile TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD overtime_policy ON employee_pay_profile TYPE none | record<labor_policy> | null PERMISSIONS FULL;
DEFINE FIELD pay_type ON employee_pay_profile TYPE string PERMISSIONS FULL;
DEFINE FIELD weekend_policy ON employee_pay_profile TYPE none | record<labor_policy> | null PERMISSIONS FULL;
DEFINE FIELD work_weekdays ON employee_pay_profile TYPE any DEFAULT [] PERMISSIONS FULL;

DEFINE INDEX epp_employee_dates ON employee_pay_profile FIELDS employee, effective_from;


-- ------------------------------
-- TABLE: employee_performance_note
-- ------------------------------

DEFINE TABLE employee_performance_note TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD content ON employee_performance_note TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON employee_performance_note TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON employee_performance_note TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD employee ON employee_performance_note TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD severity ON employee_performance_note TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD title ON employee_performance_note TYPE string PERMISSIONS FULL;
DEFINE FIELD type ON employee_performance_note TYPE string PERMISSIONS FULL;
DEFINE FIELD visible_to_employee ON employee_performance_note TYPE bool DEFAULT false PERMISSIONS FULL;

DEFINE INDEX epn_employee ON employee_performance_note FIELDS employee;


-- ------------------------------
-- TABLE: extra
-- ------------------------------

DEFINE TABLE extra TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD branch_id ON extra TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: extras
-- ------------------------------

DEFINE TABLE extras TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD apply_to_all ON extras TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD name ON extras TYPE string PERMISSIONS FULL;
DEFINE FIELD order_types ON extras TYPE none | array<record<order_type>> | null PERMISSIONS FULL;
DEFINE FIELD order_types.* ON extras TYPE record<order_type> PERMISSIONS FULL;
DEFINE FIELD payment_types ON extras TYPE none | array<record<payment_type>> | null PERMISSIONS FULL;
DEFINE FIELD payment_types.* ON extras TYPE record<payment_type> PERMISSIONS FULL;
DEFINE FIELD tables ON extras TYPE none | array<record<floor_table>> | null PERMISSIONS FULL;
DEFINE FIELD tables.* ON extras TYPE record<floor_table> PERMISSIONS FULL;
DEFINE FIELD `value` ON extras TYPE any PERMISSIONS FULL;



-- ------------------------------
-- TABLE: floor
-- ------------------------------

DEFINE TABLE floor TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD background ON floor TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD background_image ON floor TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD background_image_mime ON floor TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD color ON floor TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON floor TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON floor TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON floor TYPE int PERMISSIONS FULL;



-- ------------------------------
-- TABLE: floor_table
-- ------------------------------

DEFINE TABLE floor_table TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allow_multiple_orders ON floor_table TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD ask_for_covers ON floor_table TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD background ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD background_image ON floor_table TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD background_image_mime ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD block_source ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD capacity ON floor_table TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD categories ON floor_table TYPE none | array<record<category>> | null PERMISSIONS FULL;
DEFINE FIELD categories.* ON floor_table TYPE record<category> PERMISSIONS FULL;
DEFINE FIELD color ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON floor_table TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD floor ON floor_table TYPE none | record<floor> | null PERMISSIONS FULL;
DEFINE FIELD height ON floor_table TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD is_block ON floor_table TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD is_locked ON floor_table TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD locked_at ON floor_table TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD locked_by ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD name ON floor_table TYPE string PERMISSIONS FULL;
DEFINE FIELD number ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD order_types ON floor_table TYPE none | array<record<order_type>> | null PERMISSIONS FULL;
DEFINE FIELD order_types.* ON floor_table TYPE record<order_type> PERMISSIONS FULL;
DEFINE FIELD payment_types ON floor_table TYPE none | array<record<payment_type>> | null PERMISSIONS FULL;
DEFINE FIELD payment_types.* ON floor_table TYPE record<payment_type> PERMISSIONS FULL;
DEFINE FIELD priority ON floor_table TYPE int PERMISSIONS FULL;
DEFINE FIELD rounded ON floor_table TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD width ON floor_table TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD x ON floor_table TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD y ON floor_table TYPE none | float | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_entity_mapping
-- ------------------------------

DEFINE TABLE integration_entity_mapping TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD entity_type ON integration_entity_mapping TYPE string PERMISSIONS FULL;
DEFINE FIELD external_id ON integration_entity_mapping TYPE string PERMISSIONS FULL;
DEFINE FIELD external_payload ON integration_entity_mapping TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD posr_id ON integration_entity_mapping TYPE string PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_entity_mapping TYPE string PERMISSIONS FULL;
DEFINE FIELD tenant_id ON integration_entity_mapping TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_entity_mapping TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

DEFINE INDEX idx_entity_mapping_external ON integration_entity_mapping FIELDS provider_id, tenant_id, entity_type, external_id UNIQUE;
DEFINE INDEX idx_entity_mapping_posr ON integration_entity_mapping FIELDS provider_id, tenant_id, entity_type, posr_id UNIQUE;


-- ------------------------------
-- TABLE: integration_kra_counter
-- ------------------------------

DEFINE TABLE integration_kra_counter TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD tin ON integration_kra_counter TYPE string PERMISSIONS FULL;
DEFINE FIELD bhf_id ON integration_kra_counter TYPE string PERMISSIONS FULL;
DEFINE FIELD next_invc_no ON integration_kra_counter TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD next_sar_no ON integration_kra_counter TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD next_item_seq ON integration_kra_counter TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_kra_counter TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_kra_counter TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX idx_kra_counter_tin_bhf ON integration_kra_counter FIELDS tin, bhf_id UNIQUE;


-- ------------------------------
-- TABLE: integration_execution_history
-- ------------------------------

DEFINE TABLE integration_execution_history TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD action ON integration_execution_history TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_execution_history TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD error ON integration_execution_history TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_execution_history TYPE string PERMISSIONS FULL;
DEFINE FIELD request_payload ON integration_execution_history TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD response_payload ON integration_execution_history TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD status ON integration_execution_history TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_installed_provider
-- ------------------------------

DEFINE TABLE integration_installed_provider TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD enabled ON integration_installed_provider TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_installed_provider TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_installed_provider TYPE datetime DEFAULT time::now() PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_oauth_credential
-- ------------------------------

DEFINE TABLE integration_oauth_credential TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD access_token_enc ON integration_oauth_credential TYPE string PERMISSIONS FULL;
DEFINE FIELD company_name ON integration_oauth_credential TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD expires_at ON integration_oauth_credential TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_oauth_credential TYPE string PERMISSIONS FULL;
DEFINE FIELD refresh_token_enc ON integration_oauth_credential TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD scopes ON integration_oauth_credential TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON integration_oauth_credential TYPE string DEFAULT 'connected' PERMISSIONS FULL;
DEFINE FIELD tenant_id ON integration_oauth_credential TYPE string PERMISSIONS FULL;
DEFINE FIELD token_type ON integration_oauth_credential TYPE string DEFAULT 'bearer' PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_oauth_credential TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

DEFINE INDEX idx_oauth_credential ON integration_oauth_credential FIELDS provider_id, tenant_id UNIQUE;

DEFINE EVENT audit_oauth_credential_update ON integration_oauth_credential WHEN $event == 'UPDATE' OR $event == 'CREATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: type::string($event), table_name: 'integration_oauth_credential', record_id: type::string($after.id), changed_fields: object::keys($after) ?? [], source: 'surreal-event' } };

-- ------------------------------
-- TABLE: integration_oauth_state
-- ------------------------------

DEFINE TABLE integration_oauth_state TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD expires_at ON integration_oauth_state TYPE datetime PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_oauth_state TYPE string PERMISSIONS FULL;
DEFINE FIELD redirect_path ON integration_oauth_state TYPE string DEFAULT '/' PERMISSIONS FULL;
DEFINE FIELD state ON integration_oauth_state TYPE string PERMISSIONS FULL;
DEFINE FIELD used_at ON integration_oauth_state TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD user_id ON integration_oauth_state TYPE string PERMISSIONS FULL;

DEFINE INDEX idx_oauth_state ON integration_oauth_state FIELDS state UNIQUE;


-- ------------------------------
-- TABLE: integration_order_fiscal
-- ------------------------------

DEFINE TABLE integration_order_fiscal TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD code ON integration_order_fiscal TYPE any PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_order_fiscal TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD error ON integration_order_fiscal TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD invoice_number ON integration_order_fiscal TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD order ON integration_order_fiscal TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_order_fiscal TYPE string PERMISSIONS FULL;
DEFINE FIELD qr_priority ON integration_order_fiscal TYPE number DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD qrcode ON integration_order_fiscal TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD request_payload ON integration_order_fiscal TYPE any PERMISSIONS FULL;
DEFINE FIELD response_payload ON integration_order_fiscal TYPE any PERMISSIONS FULL;
DEFINE FIELD selected_for_print ON integration_order_fiscal TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD status ON integration_order_fiscal TYPE string PERMISSIONS FULL;
DEFINE FIELD submitted_at ON integration_order_fiscal TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

DEFINE INDEX idx_integration_order_fiscal_order ON integration_order_fiscal FIELDS order;
DEFINE INDEX idx_integration_order_fiscal_order_provider ON integration_order_fiscal FIELDS order, provider_id;


-- ------------------------------
-- TABLE: integration_provider
-- ------------------------------

DEFINE TABLE integration_provider TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON integration_provider TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD enabled ON integration_provider TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD id ON integration_provider TYPE string PERMISSIONS FULL;
DEFINE FIELD manifest ON integration_provider TYPE any PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_provider TYPE datetime DEFAULT time::now() PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_provider_certificate
-- ------------------------------

DEFINE TABLE integration_provider_certificate TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON integration_provider_certificate TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD expires_at ON integration_provider_certificate TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON integration_provider_certificate TYPE string PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_provider_certificate TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_provider_config
-- ------------------------------

DEFINE TABLE integration_provider_config TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD provider_id ON integration_provider_config TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_provider_config TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD values ON integration_provider_config TYPE any DEFAULT {  } PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_provider_health
-- ------------------------------

DEFINE TABLE integration_provider_health TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD authentication_status ON integration_provider_health TYPE string PERMISSIONS FULL;
DEFINE FIELD average_response_time_ms ON integration_provider_health TYPE none | number | null PERMISSIONS FULL;
DEFINE FIELD certificate_expiry ON integration_provider_health TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD errors ON integration_provider_health TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD failed_jobs ON integration_provider_health TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD last_synchronization ON integration_provider_health TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD pending_jobs ON integration_provider_health TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_provider_health TYPE string PERMISSIONS FULL;
DEFINE FIELD status ON integration_provider_health TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_provider_health TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD version ON integration_provider_health TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_provider_secret
-- ------------------------------

DEFINE TABLE integration_provider_secret TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: integration_provider_webhook
-- ------------------------------

DEFINE TABLE integration_provider_webhook TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD event_name ON integration_provider_webhook TYPE string PERMISSIONS FULL;
DEFINE FIELD payload ON integration_provider_webhook TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_provider_webhook TYPE string PERMISSIONS FULL;
DEFINE FIELD received_at ON integration_provider_webhook TYPE datetime DEFAULT time::now() PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_queue
-- ------------------------------

DEFINE TABLE integration_queue TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD action ON integration_queue TYPE string PERMISSIONS FULL;
DEFINE FIELD attempts ON integration_queue TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_queue TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD dedupe_key ON integration_queue TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD max_retries ON integration_queue TYPE int DEFAULT 5 PERMISSIONS FULL;
DEFINE FIELD next_run_at ON integration_queue TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD partition_key ON integration_queue TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payload ON integration_queue TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_queue TYPE string PERMISSIONS FULL;
DEFINE FIELD status ON integration_queue TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_queue TYPE datetime DEFAULT time::now() PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_queue_attempt
-- ------------------------------

DEFINE TABLE integration_queue_attempt TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD attempts ON integration_queue_attempt TYPE int PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_queue_attempt TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD error ON integration_queue_attempt TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD job_id ON integration_queue_attempt TYPE string PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_queue_attempt TYPE string PERMISSIONS FULL;
DEFINE FIELD status ON integration_queue_attempt TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_schedule
-- ------------------------------

DEFINE TABLE integration_schedule TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD enabled ON integration_schedule TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD interval_ms ON integration_schedule TYPE int PERMISSIONS FULL;
DEFINE FIELD name ON integration_schedule TYPE string PERMISSIONS FULL;
DEFINE FIELD next_run_at ON integration_schedule TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_schedule TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON integration_schedule TYPE datetime DEFAULT time::now() PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_sync_failure
-- ------------------------------

DEFINE TABLE integration_sync_failure TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD action ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON integration_sync_failure TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD entity_type ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD error ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD error_category ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD posr_id ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_sync_failure TYPE string PERMISSIONS FULL;
DEFINE FIELD retriable ON integration_sync_failure TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD retry_count ON integration_sync_failure TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD tenant_id ON integration_sync_failure TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: integration_sync_run
-- ------------------------------

DEFINE TABLE integration_sync_run TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD cursor ON integration_sync_run TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD error ON integration_sync_run TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD finished_at ON integration_sync_run TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD mode ON integration_sync_run TYPE string PERMISSIONS FULL;
DEFINE FIELD progress ON integration_sync_run TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD provider_id ON integration_sync_run TYPE string PERMISSIONS FULL;
DEFINE FIELD started_at ON integration_sync_run TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD status ON integration_sync_run TYPE string PERMISSIONS FULL;
DEFINE FIELD tenant_id ON integration_sync_run TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_adjustment
-- ------------------------------

DEFINE TABLE inventory_adjustment TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_adjustment TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_adjustment TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_adjustment TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_adjustment TYPE int PERMISSIONS FULL;
DEFINE FIELD items ON inventory_adjustment TYPE none | array<record<inventory_adjustment_item>> | null PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_adjustment TYPE record<inventory_adjustment_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_adjustment TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD notes ON inventory_adjustment TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_adjustment TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD reason ON inventory_adjustment TYPE string PERMISSIONS FULL;
DEFINE FIELD status ON inventory_adjustment TYPE string DEFAULT 'draft' PERMISSIONS FULL;
DEFINE FIELD store ON inventory_adjustment TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_adjustment TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_adjustment TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX ia_created_at ON inventory_adjustment FIELDS created_at;
DEFINE INDEX ia_location_created_at ON inventory_adjustment FIELDS location, created_at;
DEFINE INDEX ia_status_created_at ON inventory_adjustment FIELDS status, created_at;
DEFINE INDEX inventory_adjustment_invoice ON inventory_adjustment FIELDS invoice_number UNIQUE;


-- ------------------------------
-- TABLE: inventory_adjustment_item
-- ------------------------------

DEFINE TABLE inventory_adjustment_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD adjustment ON inventory_adjustment_item TYPE none | record<inventory_adjustment> | null PERMISSIONS FULL;
DEFINE FIELD comments ON inventory_adjustment_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_adjustment_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_adjustment_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD quantity_change ON inventory_adjustment_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_adjustment_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_adjustment_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_adjustment_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD store ON inventory_adjustment_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD unit_cost ON inventory_adjustment_item TYPE none | float | null PERMISSIONS FULL;

DEFINE INDEX iai_adjustment ON inventory_adjustment_item FIELDS adjustment;
DEFINE INDEX iai_item ON inventory_adjustment_item FIELDS item;
DEFINE INDEX iai_item_location ON inventory_adjustment_item FIELDS item, location;


-- ------------------------------
-- TABLE: inventory_category
-- ------------------------------

DEFINE TABLE inventory_category TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON inventory_category TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON inventory_category TYPE none | int | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_issue
-- ------------------------------

DEFINE TABLE inventory_issue TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_issue TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_issue TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_issue TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_issue TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_issue TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_issue TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_issue TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_issue TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_issue TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD issued_to ON inventory_issue TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD items ON inventory_issue TYPE array<record<inventory_issue_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_issue TYPE record<inventory_issue_item> PERMISSIONS FULL;
DEFINE FIELD kitchen ON inventory_issue TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD location ON inventory_issue TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD parent ON inventory_issue TYPE none | record<inventory_issue> | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_issue TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_issue TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD revision ON inventory_issue TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD status ON inventory_issue TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD store ON inventory_issue TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD superseded_by ON inventory_issue TYPE none | record<inventory_issue> | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_issue TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_issue TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX ii_created_at ON inventory_issue FIELDS created_at;
DEFINE INDEX ii_invoice_number ON inventory_issue FIELDS invoice_number UNIQUE;
DEFINE INDEX ii_location_created_at ON inventory_issue FIELDS location, created_at;
DEFINE INDEX ii_status_created_at ON inventory_issue FIELDS status, created_at;
DEFINE INDEX invoice_number ON inventory_issue FIELDS invoice_number UNIQUE;


-- ------------------------------
-- TABLE: inventory_issue_item
-- ------------------------------

DEFINE TABLE inventory_issue_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON inventory_issue_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD comments ON inventory_issue_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD issue ON inventory_issue_item TYPE none | record<inventory_issue> | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_issue_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_issue_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD price ON inventory_issue_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_issue_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_issue_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_issue_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_issue_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD requested ON inventory_issue_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD store ON inventory_issue_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;

DEFINE INDEX iii_issue ON inventory_issue_item FIELDS issue;
DEFINE INDEX iii_item_location ON inventory_issue_item FIELDS item, location;


-- ------------------------------
-- TABLE: inventory_issue_return
-- ------------------------------

DEFINE TABLE inventory_issue_return TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_issue_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_issue_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_issue_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_issue_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_issue_return TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_issue_return TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_issue_return TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_issue_return TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_issue_return TYPE int PERMISSIONS FULL;
DEFINE FIELD issuance ON inventory_issue_return TYPE none | record<inventory_issue> | null PERMISSIONS FULL;
DEFINE FIELD issued_to ON inventory_issue_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD items ON inventory_issue_return TYPE array<record<inventory_issue_return_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_issue_return TYPE record<inventory_issue_return_item> PERMISSIONS FULL;
DEFINE FIELD kitchen ON inventory_issue_return TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD location ON inventory_issue_return TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_issue_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_issue_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD status ON inventory_issue_return TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD store ON inventory_issue_return TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_issue_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_issue_return TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX iir_created_at ON inventory_issue_return FIELDS created_at;
DEFINE INDEX iir_invoice_number ON inventory_issue_return FIELDS invoice_number UNIQUE;
DEFINE INDEX iir_location_created_at ON inventory_issue_return FIELDS location, created_at;
DEFINE INDEX iir_status_created_at ON inventory_issue_return FIELDS status, created_at;
DEFINE INDEX invoice_number ON inventory_issue_return FIELDS invoice_number UNIQUE;


-- ------------------------------
-- TABLE: inventory_issue_return_item
-- ------------------------------

DEFINE TABLE inventory_issue_return_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD comments ON inventory_issue_return_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD inventory_issue_return ON inventory_issue_return_item TYPE none | record<inventory_issue_return> | null PERMISSIONS FULL;
DEFINE FIELD issue_return ON inventory_issue_return_item TYPE none | record<inventory_issue_return> | null PERMISSIONS FULL;
DEFINE FIELD issued ON inventory_issue_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD issued_item ON inventory_issue_return_item TYPE none | record<inventory_issue_item> | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_issue_return_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_issue_return_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD price ON inventory_issue_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_issue_return_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_issue_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_issue_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_issue_return_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD store ON inventory_issue_return_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;

DEFINE INDEX iiri_issue_return ON inventory_issue_return_item FIELDS issue_return;
DEFINE INDEX iiri_item ON inventory_issue_return_item FIELDS item;


-- ------------------------------
-- TABLE: inventory_item
-- ------------------------------

DEFINE TABLE inventory_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD average_price ON inventory_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD base_quantity ON inventory_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD category ON inventory_item TYPE none | record<inventory_category> | null PERMISSIONS FULL;
DEFINE FIELD code ON inventory_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON inventory_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD item_types ON inventory_item TYPE array<string> DEFAULT ['raw'] ASSERT array::len($value) > 0 PERMISSIONS FULL;
DEFINE FIELD locations ON inventory_item TYPE none | array<record<inventory_location>> | null PERMISSIONS FULL;
DEFINE FIELD locations.* ON inventory_item TYPE record<inventory_location> PERMISSIONS FULL;
DEFINE FIELD name ON inventory_item TYPE string PERMISSIONS FULL;
DEFINE FIELD price ON inventory_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD reorder_levels ON inventory_item TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD stores ON inventory_item TYPE none | array<record<inventory_store>> | null PERMISSIONS FULL;
DEFINE FIELD stores.* ON inventory_item TYPE record<inventory_store> PERMISSIONS FULL;
DEFINE FIELD suppliers ON inventory_item TYPE array<record<inventory_supplier>> PERMISSIONS FULL;
DEFINE FIELD suppliers.* ON inventory_item TYPE record<inventory_supplier> PERMISSIONS FULL;
DEFINE FIELD taxable ON inventory_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD uom ON inventory_item TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_item_group
-- ------------------------------

DEFINE TABLE inventory_item_group TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD base_quantity ON inventory_item_group TYPE float PERMISSIONS FULL;
DEFINE FIELD main_item ON inventory_item_group TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD sub_items ON inventory_item_group TYPE array<record<inventory_item_group_item>> PERMISSIONS FULL;
DEFINE FIELD sub_items.* ON inventory_item_group TYPE record<inventory_item_group_item> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_item_group_item
-- ------------------------------

DEFINE TABLE inventory_item_group_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD item ON inventory_item_group_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_item_group_item TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_item_waste
-- ------------------------------

DEFINE TABLE inventory_item_waste TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_item_waste TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_item_waste TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_item_waste TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_item_waste TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_item_waste TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_item_waste TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_item_waste TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_item_waste TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_item_waste TYPE int PERMISSIONS FULL;
DEFINE FIELD issue ON inventory_item_waste TYPE none | record<inventory_issue> | null PERMISSIONS FULL;
DEFINE FIELD items ON inventory_item_waste TYPE array<record<inventory_item_waste_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_item_waste TYPE record<inventory_item_waste_item> PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_item_waste TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_item_waste TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD purchase ON inventory_item_waste TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD status ON inventory_item_waste TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_item_waste TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_item_waste TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX iiw_created_at ON inventory_item_waste FIELDS created_at;
DEFINE INDEX iiw_invoice_number ON inventory_item_waste FIELDS invoice_number UNIQUE;
DEFINE INDEX iiw_status_created_at ON inventory_item_waste FIELDS status, created_at;
DEFINE INDEX invoice_number ON inventory_item_waste FIELDS invoice_number UNIQUE;


-- ------------------------------
-- TABLE: inventory_item_waste_item
-- ------------------------------

DEFINE TABLE inventory_item_waste_item TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD comments ON inventory_item_waste_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_item_waste_item TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_item_waste_item TYPE string PERMISSIONS FULL;
DEFINE FIELD issue_item ON inventory_item_waste_item TYPE none | record<inventory_issue_item> | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_item_waste_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_item_waste_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD price ON inventory_item_waste_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD purchase_item ON inventory_item_waste_item TYPE none | record<inventory_purchase_item> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_item_waste_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_item_waste_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_item_waste_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_item_waste_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD source ON inventory_item_waste_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD store ON inventory_item_waste_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD waste ON inventory_item_waste_item TYPE none | record<inventory_item_waste> | null PERMISSIONS FULL;

DEFINE INDEX iiwi_item ON inventory_item_waste_item FIELDS item;
DEFINE INDEX iiwi_waste ON inventory_item_waste_item FIELDS waste;


-- ------------------------------
-- TABLE: inventory_ledger
-- ------------------------------

DEFINE TABLE inventory_ledger TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD batch_code ON inventory_ledger TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD business_date ON inventory_ledger TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_ledger TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_ledger TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD expiry_date ON inventory_ledger TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD inventory_item ON inventory_ledger TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD inventory_location ON inventory_ledger TYPE record<inventory_location> PERMISSIONS FULL;
DEFINE FIELD ledger_key ON inventory_ledger TYPE string PERMISSIONS FULL;
DEFINE FIELD manufacturing_date ON inventory_ledger TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD notes ON inventory_ledger TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD quantity_change ON inventory_ledger TYPE float PERMISSIONS FULL;
DEFINE FIELD reference_id ON inventory_ledger TYPE string PERMISSIONS FULL;
DEFINE FIELD reference_item ON inventory_ledger TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD reference_type ON inventory_ledger TYPE string PERMISSIONS FULL;
DEFINE FIELD reversal_of ON inventory_ledger TYPE none | record<inventory_ledger> | null PERMISSIONS FULL;
DEFINE FIELD total_cost ON inventory_ledger TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD unit_cost ON inventory_ledger TYPE none | float | null PERMISSIONS FULL;

DEFINE INDEX inventory_ledger_business_date ON inventory_ledger FIELDS business_date;
DEFINE INDEX inventory_ledger_item_location ON inventory_ledger FIELDS inventory_item, inventory_location;
DEFINE INDEX inventory_ledger_key ON inventory_ledger FIELDS ledger_key UNIQUE;
DEFINE INDEX inventory_ledger_reference ON inventory_ledger FIELDS reference_type, reference_id;


-- ------------------------------
-- TABLE: inventory_location
-- ------------------------------

DEFINE TABLE inventory_location TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON inventory_location TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD is_active ON inventory_location TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD linked_kitchen ON inventory_location TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD linked_store ON inventory_location TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD name ON inventory_location TYPE string PERMISSIONS FULL;
DEFINE FIELD type ON inventory_location TYPE string PERMISSIONS FULL;

DEFINE INDEX inventory_location_kitchen ON inventory_location FIELDS linked_kitchen;
DEFINE INDEX inventory_location_store ON inventory_location FIELDS linked_store;


-- ------------------------------
-- TABLE: inventory_purchase
-- ------------------------------

DEFINE TABLE inventory_purchase TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_purchase TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_purchase TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_purchase TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_purchase TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD comments ON inventory_purchase TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD cost_allocation_snapshot ON inventory_purchase TYPE any PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_purchase TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_purchase TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_purchase TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_purchase TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD extras ON inventory_purchase TYPE any PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_purchase TYPE int PERMISSIONS FULL;
DEFINE FIELD items ON inventory_purchase TYPE array<record<inventory_purchase_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_purchase TYPE record<inventory_purchase_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_purchase TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD method ON inventory_purchase TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD parent ON inventory_purchase TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD payment_method ON inventory_purchase TYPE none | record<payment_type> | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_purchase TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_purchase TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD purchase_order ON inventory_purchase TYPE none | record<inventory_purchase_order> | null PERMISSIONS FULL;
DEFINE FIELD revision ON inventory_purchase TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD status ON inventory_purchase TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD store ON inventory_purchase TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD superseded_by ON inventory_purchase TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD supplier ON inventory_purchase TYPE none | record<inventory_supplier> | null PERMISSIONS FULL;
DEFINE FIELD tax_amount ON inventory_purchase TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tax_rate ON inventory_purchase TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_purchase TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_purchase TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX invoice_number ON inventory_purchase FIELDS invoice_number UNIQUE;
DEFINE INDEX ip_created_at ON inventory_purchase FIELDS created_at;
DEFINE INDEX ip_invoice_number ON inventory_purchase FIELDS invoice_number UNIQUE;
DEFINE INDEX ip_location_created_at ON inventory_purchase FIELDS location, created_at;
DEFINE INDEX ip_status_created_at ON inventory_purchase FIELDS status, created_at;
DEFINE INDEX ip_supplier ON inventory_purchase FIELDS supplier;


-- ------------------------------
-- TABLE: inventory_purchase_item
-- ------------------------------

DEFINE TABLE inventory_purchase_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allocated_discount ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD allocated_extra_cost ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD allocated_tax ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD base_quantity ON inventory_purchase_item TYPE float PERMISSIONS FULL;
DEFINE FIELD code ON inventory_purchase_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD comments ON inventory_purchase_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD expiry_date ON inventory_purchase_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD final_unit_cost ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD is_done ON inventory_purchase_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_purchase_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_purchase_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD manufacturing_date ON inventory_purchase_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD price ON inventory_purchase_item TYPE float PERMISSIONS FULL;
DEFINE FIELD purchase ON inventory_purchase_item TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD purchase_price ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_purchase_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_purchase_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD requested ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD store ON inventory_purchase_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD supplier ON inventory_purchase_item TYPE none | record<inventory_supplier> | null PERMISSIONS FULL;
DEFINE FIELD taxable ON inventory_purchase_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD total_inventory_cost ON inventory_purchase_item TYPE none | float | null PERMISSIONS FULL;

DEFINE INDEX ipi_item_location ON inventory_purchase_item FIELDS item, location;
DEFINE INDEX ipi_purchase ON inventory_purchase_item FIELDS purchase;


-- ------------------------------
-- TABLE: inventory_purchase_order
-- ------------------------------

DEFINE TABLE inventory_purchase_order TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_purchase_order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_purchase_order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_purchase_order TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_purchase_order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_purchase_order TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_purchase_order TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD items ON inventory_purchase_order TYPE array<record<inventory_purchase_order_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_purchase_order TYPE record<inventory_purchase_order_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_purchase_order TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD po_number ON inventory_purchase_order TYPE int PERMISSIONS FULL;
DEFINE FIELD rejected_at ON inventory_purchase_order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD rejected_by ON inventory_purchase_order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD status ON inventory_purchase_order TYPE string PERMISSIONS FULL;
DEFINE FIELD store ON inventory_purchase_order TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD submitted_at ON inventory_purchase_order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD submitted_by ON inventory_purchase_order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD supplier ON inventory_purchase_order TYPE none | record<inventory_supplier> | null PERMISSIONS FULL;

DEFINE INDEX ipo_created_at ON inventory_purchase_order FIELDS created_at;
DEFINE INDEX ipo_location_created_at ON inventory_purchase_order FIELDS location, created_at;
DEFINE INDEX ipo_po_number ON inventory_purchase_order FIELDS po_number UNIQUE;
DEFINE INDEX ipo_status_created_at ON inventory_purchase_order FIELDS status, created_at;
DEFINE INDEX ipo_supplier ON inventory_purchase_order FIELDS supplier;
DEFINE INDEX po_number ON inventory_purchase_order FIELDS po_number UNIQUE;


-- ------------------------------
-- TABLE: inventory_purchase_order_item
-- ------------------------------

DEFINE TABLE inventory_purchase_order_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD item ON inventory_purchase_order_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD price ON inventory_purchase_order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD purchase_order ON inventory_purchase_order_item TYPE none | record<inventory_purchase_order> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_purchase_order_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_purchase_order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_purchase_order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_purchase_order_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD supplier ON inventory_purchase_order_item TYPE none | record<inventory_supplier> | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_purchase_payment
-- ------------------------------

DEFINE TABLE inventory_purchase_payment TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD amount ON inventory_purchase_payment TYPE float PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_purchase_payment TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD payment_type ON inventory_purchase_payment TYPE record<payment_type> PERMISSIONS FULL;
DEFINE FIELD purchase ON inventory_purchase_payment TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD supplier ON inventory_purchase_payment TYPE record<inventory_supplier> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_purchase_return
-- ------------------------------

DEFINE TABLE inventory_purchase_return TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON inventory_purchase_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON inventory_purchase_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON inventory_purchase_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON inventory_purchase_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON inventory_purchase_return TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON inventory_purchase_return TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD documents ON inventory_purchase_return TYPE none | array<record<document>> | null PERMISSIONS FULL;
DEFINE FIELD documents.* ON inventory_purchase_return TYPE record<document> PERMISSIONS FULL;
DEFINE FIELD invoice_number ON inventory_purchase_return TYPE int PERMISSIONS FULL;
DEFINE FIELD items ON inventory_purchase_return TYPE array<record<inventory_purchase_return_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON inventory_purchase_return TYPE record<inventory_purchase_return_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_purchase_return TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON inventory_purchase_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON inventory_purchase_return TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD purchase ON inventory_purchase_return TYPE none | record<inventory_purchase> | null PERMISSIONS FULL;
DEFINE FIELD status ON inventory_purchase_return TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD store ON inventory_purchase_return TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON inventory_purchase_return TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON inventory_purchase_return TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX invoice_number ON inventory_purchase_return FIELDS invoice_number UNIQUE;
DEFINE INDEX ipr_created_at ON inventory_purchase_return FIELDS created_at;
DEFINE INDEX ipr_invoice_number ON inventory_purchase_return FIELDS invoice_number UNIQUE;
DEFINE INDEX ipr_location_created_at ON inventory_purchase_return FIELDS location, created_at;
DEFINE INDEX ipr_status_created_at ON inventory_purchase_return FIELDS status, created_at;


-- ------------------------------
-- TABLE: inventory_purchase_return_item
-- ------------------------------

DEFINE TABLE inventory_purchase_return_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD comments ON inventory_purchase_return_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD item ON inventory_purchase_return_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON inventory_purchase_return_item TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD price ON inventory_purchase_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD purchase_item ON inventory_purchase_return_item TYPE none | record<inventory_purchase_item> | null PERMISSIONS FULL;
DEFINE FIELD purchase_return ON inventory_purchase_return_item TYPE none | record<inventory_purchase_return> | null PERMISSIONS FULL;
DEFINE FIELD purchased ON inventory_purchase_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD quantity ON inventory_purchase_return_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON inventory_purchase_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON inventory_purchase_return_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON inventory_purchase_return_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD store ON inventory_purchase_return_item TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD supplier ON inventory_purchase_return_item TYPE none | record<inventory_supplier> | null PERMISSIONS FULL;

DEFINE INDEX ipri_item ON inventory_purchase_return_item FIELDS item;
DEFINE INDEX ipri_purchase_return ON inventory_purchase_return_item FIELDS purchase_return;


-- ------------------------------
-- TABLE: inventory_store
-- ------------------------------

DEFINE TABLE inventory_store TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON inventory_store TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_supplier
-- ------------------------------

DEFINE TABLE inventory_supplier TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD address ON inventory_supplier TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD email ON inventory_supplier TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD name ON inventory_supplier TYPE string PERMISSIONS FULL;
DEFINE FIELD payments ON inventory_supplier TYPE none | array<record<inventory_purchase_payment>> | null PERMISSIONS FULL;
DEFINE FIELD payments.* ON inventory_supplier TYPE record<inventory_purchase_payment> PERMISSIONS FULL;
DEFINE FIELD phone ON inventory_supplier TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD purchases ON inventory_supplier TYPE none | array<record<inventory_purchase>> | null PERMISSIONS FULL;
DEFINE FIELD purchases.* ON inventory_supplier TYPE record<inventory_purchase> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: inventory_uom
-- ------------------------------

DEFINE TABLE inventory_uom TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON inventory_uom TYPE string PERMISSIONS FULL;
DEFINE FIELD name ON inventory_uom TYPE string PERMISSIONS FULL;
DEFINE FIELD family ON inventory_uom TYPE string ASSERT $value IN ["weight", "volume", "count", "pack"] PERMISSIONS FULL;
DEFINE FIELD base_factor ON inventory_uom TYPE float ASSERT $value > 0 PERMISSIONS FULL;
DEFINE FIELD is_system ON inventory_uom TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD is_active ON inventory_uom TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD sort ON inventory_uom TYPE int DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX inventory_uom_code ON inventory_uom FIELDS code UNIQUE;
DEFINE INDEX inventory_uom_family ON inventory_uom FIELDS family;
DEFINE INDEX inventory_uom_sort ON inventory_uom FIELDS sort;



-- ------------------------------
-- TABLE: kitchen
-- ------------------------------

DEFINE TABLE kitchen TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD deleted_at ON kitchen TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD items ON kitchen TYPE array<record<menu_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON kitchen TYPE record<menu_item> PERMISSIONS FULL;
DEFINE FIELD name ON kitchen TYPE string PERMISSIONS FULL;
DEFINE FIELD printers ON kitchen TYPE none | array<record<printer>> | null PERMISSIONS FULL;
DEFINE FIELD printers.* ON kitchen TYPE record<printer> PERMISSIONS FULL;
DEFINE FIELD priority ON kitchen TYPE int PERMISSIONS FULL;



-- ------------------------------
-- TABLE: kitchen_complimentary_item
-- ------------------------------

DEFINE TABLE kitchen_complimentary_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON kitchen_complimentary_item TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON kitchen_complimentary_item TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD item ON kitchen_complimentary_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD ledger_waste_item ON kitchen_complimentary_item TYPE none | record<inventory_item_waste_item> | null PERMISSIONS FULL;
DEFINE FIELD order_item ON kitchen_complimentary_item TYPE none | record<order_item> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON kitchen_complimentary_item TYPE float PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_complimentary_item TYPE record<kitchen_reconciliation> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: kitchen_reconciliation
-- ------------------------------

DEFINE TABLE kitchen_reconciliation TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD business_date ON kitchen_reconciliation TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON kitchen_reconciliation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON kitchen_reconciliation TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD date_from ON kitchen_reconciliation TYPE datetime PERMISSIONS FULL;
DEFINE FIELD date_to ON kitchen_reconciliation TYPE datetime PERMISSIONS FULL;
DEFINE FIELD kitchen ON kitchen_reconciliation TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD location ON kitchen_reconciliation TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD notes ON kitchen_reconciliation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD parent ON kitchen_reconciliation TYPE none | record<kitchen_reconciliation> | null PERMISSIONS FULL;
DEFINE FIELD revision ON kitchen_reconciliation TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD status ON kitchen_reconciliation TYPE string ASSERT $value INSIDE ['draft', 'verified', 'missed'] PERMISSIONS FULL;
DEFINE FIELD superseded_by ON kitchen_reconciliation TYPE none | record<kitchen_reconciliation> | null PERMISSIONS FULL;
DEFINE FIELD verified_at ON kitchen_reconciliation TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD verified_by ON kitchen_reconciliation TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX kr_location_date_rev ON kitchen_reconciliation FIELDS location, business_date, revision UNIQUE;


-- ------------------------------
-- TABLE: kitchen_reconciliation_item
-- ------------------------------

DEFINE TABLE kitchen_reconciliation_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD actual_consumption ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD complimentary_qty ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD expected_stock ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD issued_qty ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD item ON kitchen_reconciliation_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD opening_stock ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD physical_count ON kitchen_reconciliation_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON kitchen_reconciliation_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD entered_physical_count ON kitchen_reconciliation_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_waste_qty ON kitchen_reconciliation_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_staff_meal_qty ON kitchen_reconciliation_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_complimentary_qty ON kitchen_reconciliation_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD posted_to_ledger ON kitchen_reconciliation_item TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_reconciliation_item TYPE record<kitchen_reconciliation> PERMISSIONS FULL;
DEFINE FIELD staff_meal_qty ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD theoretical_consumption ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD transfers_in ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD transfers_out ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD variance ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD waste_qty ON kitchen_reconciliation_item TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX kr_item_unique ON kitchen_reconciliation_item FIELDS reconciliation, item UNIQUE;


-- ------------------------------
-- TABLE: kitchen_reconciliation_revision
-- ------------------------------

DEFINE TABLE kitchen_reconciliation_revision TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD change_type ON kitchen_reconciliation_revision TYPE string PERMISSIONS FULL;
DEFINE FIELD changed_at ON kitchen_reconciliation_revision TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD changed_by ON kitchen_reconciliation_revision TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD field_changes ON kitchen_reconciliation_revision TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_reconciliation_revision TYPE record<kitchen_reconciliation> PERMISSIONS FULL;
DEFINE FIELD revision_number ON kitchen_reconciliation_revision TYPE int PERMISSIONS FULL;
DEFINE FIELD snapshot_after ON kitchen_reconciliation_revision TYPE any PERMISSIONS FULL;
DEFINE FIELD snapshot_before ON kitchen_reconciliation_revision TYPE any PERMISSIONS FULL;



-- ------------------------------
-- TABLE: kitchen_staff_meal
-- ------------------------------

DEFINE TABLE kitchen_staff_meal TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON kitchen_staff_meal TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON kitchen_staff_meal TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD dish ON kitchen_staff_meal TYPE none | record<menu_item> | null PERMISSIONS FULL;
DEFINE FIELD item ON kitchen_staff_meal TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD ledger_waste_item ON kitchen_staff_meal TYPE none | record<inventory_item_waste_item> | null PERMISSIONS FULL;
DEFINE FIELD notes ON kitchen_staff_meal TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD quantity ON kitchen_staff_meal TYPE float PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_staff_meal TYPE record<kitchen_reconciliation> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: kitchen_stock_count
-- ------------------------------

DEFINE TABLE kitchen_stock_count TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD counted_at ON kitchen_stock_count TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD counted_by ON kitchen_stock_count TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD item ON kitchen_stock_count TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD quantity ON kitchen_stock_count TYPE float PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_stock_count TYPE record<kitchen_reconciliation> PERMISSIONS FULL;

DEFINE INDEX ksc_recon_item ON kitchen_stock_count FIELDS reconciliation, item UNIQUE;


-- ------------------------------
-- TABLE: kitchen_waste
-- ------------------------------

DEFINE TABLE kitchen_waste TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON kitchen_waste TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON kitchen_waste TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD item ON kitchen_waste TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD ledger_waste_item ON kitchen_waste TYPE none | record<inventory_item_waste_item> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON kitchen_waste TYPE float PERMISSIONS FULL;
DEFINE FIELD reason ON kitchen_waste TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD reconciliation ON kitchen_waste TYPE record<kitchen_reconciliation> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: labor_adjustment
-- ------------------------------

DEFINE TABLE labor_adjustment TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD amount ON labor_adjustment TYPE float PERMISSIONS FULL;
DEFINE FIELD approved_by ON labor_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON labor_adjustment TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON labor_adjustment TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD currency ON labor_adjustment TYPE string DEFAULT 'USD' PERMISSIONS FULL;
DEFINE FIELD description ON labor_adjustment TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD effective_date ON labor_adjustment TYPE datetime PERMISSIONS FULL;
DEFINE FIELD employee ON labor_adjustment TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD payroll_period ON labor_adjustment TYPE none | record<payroll_period> | null PERMISSIONS FULL;
DEFINE FIELD status ON labor_adjustment TYPE string DEFAULT 'pending' PERMISSIONS FULL;
DEFINE FIELD type ON labor_adjustment TYPE string PERMISSIONS FULL;

DEFINE INDEX la_employee ON labor_adjustment FIELDS employee;


-- ------------------------------
-- TABLE: labor_audit_log
-- ------------------------------

DEFINE TABLE labor_audit_log TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD action ON labor_audit_log TYPE string PERMISSIONS FULL;
DEFINE FIELD `after` ON labor_audit_log TYPE any PERMISSIONS FULL;
DEFINE FIELD `before` ON labor_audit_log TYPE any PERMISSIONS FULL;
DEFINE FIELD changed_at ON labor_audit_log TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD changed_by ON labor_audit_log TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD entity_id ON labor_audit_log TYPE string PERMISSIONS FULL;
DEFINE FIELD entity_type ON labor_audit_log TYPE string PERMISSIONS FULL;

DEFINE INDEX lal_entity ON labor_audit_log FIELDS entity_type, entity_id;


-- ------------------------------
-- TABLE: labor_cost_event
-- ------------------------------

DEFINE TABLE labor_cost_event TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD consumed_at ON labor_cost_event TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD emitted_at ON labor_cost_event TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD event_type ON labor_cost_event TYPE string PERMISSIONS FULL;
DEFINE FIELD payload ON labor_cost_event TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD payroll_run ON labor_cost_event TYPE none | record<payroll_run> | null PERMISSIONS FULL;
DEFINE FIELD period_end ON labor_cost_event TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD period_start ON labor_cost_event TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX lce_type ON labor_cost_event FIELDS event_type;


-- ------------------------------
-- TABLE: labor_pay_rule
-- ------------------------------

DEFINE TABLE labor_pay_rule TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON labor_pay_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD conditions ON labor_pay_rule TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD deleted_at ON labor_pay_rule TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD effects ON labor_pay_rule TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD exclusive ON labor_pay_rule TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD is_active ON labor_pay_rule TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON labor_pay_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON labor_pay_rule TYPE int DEFAULT 100 PERMISSIONS FULL;
DEFINE FIELD stacking_mode ON labor_pay_rule TYPE string DEFAULT 'allow' PERMISSIONS FULL;

DEFINE INDEX lpr_active_priority ON labor_pay_rule FIELDS is_active, priority;
DEFINE INDEX lpr_code ON labor_pay_rule FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: labor_policy
-- ------------------------------

DEFINE TABLE labor_policy TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON labor_policy TYPE string PERMISSIONS FULL;
DEFINE FIELD config ON labor_policy TYPE any DEFAULT {  } PERMISSIONS FULL;
DEFINE FIELD deleted_at ON labor_policy TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD is_active ON labor_policy TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON labor_policy TYPE string PERMISSIONS FULL;
DEFINE FIELD policy_type ON labor_policy TYPE string PERMISSIONS FULL;

DEFINE INDEX lp_code ON labor_policy FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: leave_balance
-- ------------------------------

DEFINE TABLE leave_balance TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD accrued ON leave_balance TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD carried_over ON leave_balance TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD employee ON leave_balance TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD leave_type ON leave_balance TYPE record<leave_type> PERMISSIONS FULL;
DEFINE FIELD pending ON leave_balance TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD used ON leave_balance TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD year ON leave_balance TYPE int PERMISSIONS FULL;

DEFINE INDEX lb_employee_type_year ON leave_balance FIELDS employee, leave_type, year UNIQUE;


-- ------------------------------
-- TABLE: leave_request
-- ------------------------------

DEFINE TABLE leave_request TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON leave_request TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON leave_request TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD auth_permission ON leave_request TYPE none | record<auth_permission> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON leave_request TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON leave_request TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD days ON leave_request TYPE float PERMISSIONS FULL;
DEFINE FIELD employee ON leave_request TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD end_date ON leave_request TYPE datetime PERMISSIONS FULL;
DEFINE FIELD leave_type ON leave_request TYPE record<leave_type> PERMISSIONS FULL;
DEFINE FIELD reason ON leave_request TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD start_date ON leave_request TYPE datetime PERMISSIONS FULL;
DEFINE FIELD status ON leave_request TYPE string DEFAULT 'pending' PERMISSIONS FULL;

DEFINE INDEX lr_employee ON leave_request FIELDS employee;


-- ------------------------------
-- TABLE: leave_type
-- ------------------------------

DEFINE TABLE leave_type TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD accrual_rate ON leave_type TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD code ON leave_type TYPE string PERMISSIONS FULL;
DEFINE FIELD deleted_at ON leave_type TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD is_active ON leave_type TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD max_days_per_year ON leave_type TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD name ON leave_type TYPE string PERMISSIONS FULL;
DEFINE FIELD paid ON leave_type TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD requires_approval ON leave_type TYPE bool DEFAULT true PERMISSIONS FULL;

DEFINE INDEX lt_code ON leave_type FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: menu
-- ------------------------------

DEFINE TABLE menu TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD active ON menu TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD branch_id ON menu TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON menu TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD end_time ON menu TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD ends_on_next_day ON menu TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD items ON menu TYPE array<record<menu_menu_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON menu TYPE record<menu_menu_item> PERMISSIONS FULL;
DEFINE FIELD name ON menu TYPE string PERMISSIONS FULL;
DEFINE FIELD start_from ON menu TYPE none | datetime | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: menu_item
-- ------------------------------

DEFINE TABLE menu_item TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allow_half ON menu_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD allow_service_charges ON menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD branch_id ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD categories ON menu_item TYPE array<record<category>> PERMISSIONS FULL;
DEFINE FIELD categories.* ON menu_item TYPE record<category> PERMISSIONS FULL;
DEFINE FIELD cost ON menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD created_at ON menu_item TYPE none | datetime | null DEFAULT time::now() VALUE time::now() PERMISSIONS FULL;
DEFINE FIELD deleted_at ON menu_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD discount ON menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD discount_type ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD dish_photo ON menu_item TYPE none | record<document> | null PERMISSIONS FULL;
DEFINE FIELD items ON menu_item TYPE none | array<record<menu_item_recipe>> | null PERMISSIONS FULL;
DEFINE FIELD items.* ON menu_item TYPE record<menu_item_recipe> PERMISSIONS FULL;
DEFINE FIELD available ON menu_item TYPE none | bool | null DEFAULT true PERMISSIONS FULL;
DEFINE FIELD ask_quantity ON menu_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD available_qty ON menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD available_qty_set_at ON menu_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD barcode ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD barcodes ON menu_item TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD background ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD color ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD description ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD allergens ON menu_item TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD name ON menu_item TYPE string PERMISSIONS FULL;
DEFINE FIELD number ON menu_item TYPE string PERMISSIONS FULL;
DEFINE FIELD photo ON menu_item TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD position ON menu_item TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD price ON menu_item TYPE float PERMISSIONS FULL;
DEFINE FIELD priority ON menu_item TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD stage_overrides ON menu_item TYPE none | object | null PERMISSIONS FULL;
DEFINE FIELD tax ON menu_item TYPE none | record<tax> | null PERMISSIONS FULL;
DEFINE FIELD workflow ON menu_item TYPE none | record<workflow> | null PERMISSIONS FULL;

DEFINE INDEX mi_barcode ON menu_item FIELDS barcode;
DEFINE INDEX mi_number ON menu_item FIELDS number;


-- ------------------------------
-- TABLE: menu_item_modifier_group
-- ------------------------------

DEFINE TABLE menu_item_modifier_group TYPE RELATION IN menu_item OUT modifier_group SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD has_required_modifiers ON menu_item_modifier_group TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD in ON menu_item_modifier_group TYPE record<menu_item> PERMISSIONS FULL;
DEFINE FIELD out ON menu_item_modifier_group TYPE record<modifier_group> PERMISSIONS FULL;
DEFINE FIELD priority ON menu_item_modifier_group TYPE none | int | null DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD required_modifiers ON menu_item_modifier_group TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD should_auto_open ON menu_item_modifier_group TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD should_auto_select ON menu_item_modifier_group TYPE none | bool | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: menu_item_recipe
-- ------------------------------

DEFINE TABLE menu_item_recipe TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD cost ON menu_item_recipe TYPE float PERMISSIONS FULL;
DEFINE FIELD is_price_locked ON menu_item_recipe TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD item ON menu_item_recipe TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD menu_item ON menu_item_recipe TYPE none | record<menu_item> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON menu_item_recipe TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON menu_item_recipe TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON menu_item_recipe TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON menu_item_recipe TYPE none | string | null PERMISSIONS FULL;




-- ------------------------------
-- TABLE: menu_menu_item
-- ------------------------------

DEFINE TABLE menu_menu_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD active ON menu_menu_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD base_price ON menu_menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD menu_item ON menu_menu_item TYPE record<menu_item> PERMISSIONS FULL;
DEFINE FIELD modifier_overrides ON menu_menu_item TYPE any PERMISSIONS FULL;
DEFINE FIELD price ON menu_menu_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tax ON menu_menu_item TYPE none | record<tax> | null PERMISSIONS FULL;
DEFINE FIELD tax_mode ON menu_menu_item TYPE string DEFAULT 'exclusive' ASSERT $value INSIDE ['exclusive', 'inclusive'] PERMISSIONS FULL;
DEFINE FIELD taxes ON menu_menu_item TYPE none | array<record<tax>> | null PERMISSIONS FULL;
DEFINE FIELD taxes.* ON menu_menu_item TYPE record<tax> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: menu_menu_item_tax
-- ------------------------------

DEFINE TABLE menu_menu_item_tax TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD menu_menu_item ON menu_menu_item_tax TYPE record<menu_menu_item> PERMISSIONS FULL;
DEFINE FIELD priority ON menu_menu_item_tax TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD tax ON menu_menu_item_tax TYPE record<tax> PERMISSIONS FULL;

DEFINE INDEX mmit_unique ON menu_menu_item_tax FIELDS menu_menu_item, tax UNIQUE;


-- ------------------------------
-- TABLE: modifier
-- ------------------------------

DEFINE TABLE modifier TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allowed_next_groups ON modifier TYPE none | array<record<modifier_group> | none> | null PERMISSIONS FULL;
DEFINE FIELD allowed_next_groups.* ON modifier TYPE record<modifier_group> | none | null PERMISSIONS FULL;
DEFINE FIELD modifier ON modifier TYPE record<menu_item> PERMISSIONS FULL;
DEFINE FIELD next_group_overrides ON modifier TYPE any PERMISSIONS FULL;
DEFINE FIELD price ON modifier TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: modifier_group
-- ------------------------------

DEFINE TABLE modifier_group TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD background ON modifier_group TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD branch_id ON modifier_group TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD color ON modifier_group TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON modifier_group TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD modifiers ON modifier_group TYPE array<record<modifier>> PERMISSIONS FULL;
DEFINE FIELD modifiers.* ON modifier_group TYPE record<modifier> PERMISSIONS FULL;
DEFINE FIELD name ON modifier_group TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON modifier_group TYPE int PERMISSIONS FULL;



-- ------------------------------
-- TABLE: notes
-- ------------------------------

DEFINE TABLE notes TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD payments_data ON notes TYPE string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order
-- ------------------------------

DEFINE TABLE order TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD auto_id ON order TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD cashier ON order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD completed_at ON order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD coupon ON order TYPE none | record<order_coupon> | null PERMISSIONS FULL;
DEFINE FIELD covers ON order TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD created_at ON order TYPE datetime PERMISSIONS FULL;
DEFINE FIELD customer ON order TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD delivery ON order TYPE any PERMISSIONS FULL;
DEFINE FIELD discount ON order TYPE none | record<discount> | null PERMISSIONS FULL;
DEFINE FIELD discount_amount ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD discount_manager ON order TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD discount_rate ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD extras ON order TYPE none | array<record<order_extras>> | null PERMISSIONS FULL;
DEFINE FIELD extras.* ON order TYPE record<order_extras> PERMISSIONS FULL;
DEFINE FIELD floor ON order TYPE none | record<floor> | null PERMISSIONS FULL;
DEFINE FIELD invoice_display ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD invoice_number ON order TYPE int PERMISSIONS FULL;
DEFINE FIELD invoice_prefix ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD items ON order TYPE array<record<order_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON order TYPE record<order_item> PERMISSIONS FULL;
DEFINE FIELD notes ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD order_discounts ON order TYPE none | array<record<order_discount>> | null PERMISSIONS FULL;
DEFINE FIELD order_discounts.* ON order TYPE record<order_discount> PERMISSIONS FULL;
DEFINE FIELD order_taxes ON order TYPE none | array<record<order_tax>> | null PERMISSIONS FULL;
DEFINE FIELD order_taxes.* ON order TYPE record<order_tax> PERMISSIONS FULL;
DEFINE FIELD order_type ON order TYPE record<order_type> PERMISSIONS FULL;
DEFINE FIELD owner_heartbeat_at ON order TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD owner_terminal_id ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payments ON order TYPE none | array<record<order_payment>> | null PERMISSIONS FULL;
DEFINE FIELD payments.* ON order TYPE record<order_payment> PERMISSIONS FULL;
DEFINE FIELD server_version ON order TYPE none | int | null DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD service_charge ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD service_charge_amount ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD service_charge_type ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD split ON order TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD status ON order TYPE string PERMISSIONS FULL;
DEFINE FIELD `table` ON order TYPE none | record<floor_table> | null PERMISSIONS FULL;
DEFINE FIELD tags ON order TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD tags.* ON order TYPE string PERMISSIONS FULL;
DEFINE FIELD tax ON order TYPE none | record<tax> | null PERMISSIONS FULL;
DEFINE FIELD tax_amount ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tip ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tip_amount ON order TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tip_type ON order TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD updated_at ON order TYPE none | datetime | null DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD user ON order TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX order_created_at ON order FIELDS created_at;
DEFINE INDEX order_customer ON order FIELDS customer;
DEFINE INDEX order_floor ON order FIELDS floor;
DEFINE INDEX order_status ON order FIELDS status;
DEFINE INDEX order_status_created_at ON order FIELDS status, created_at;
DEFINE INDEX order_table ON order FIELDS `table`;
DEFINE INDEX order_type ON order FIELDS order_type;
DEFINE INDEX order_user ON order FIELDS user;


-- ------------------------------
-- TABLE: order_coupon
-- ------------------------------

DEFINE TABLE order_coupon TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD coupon ON order_coupon TYPE record<coupon> PERMISSIONS FULL;
DEFINE FIELD created_at ON order_coupon TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD discount ON order_coupon TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_discount
-- ------------------------------

DEFINE TABLE order_discount TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD application_type ON order_discount TYPE string PERMISSIONS FULL;
DEFINE FIELD applied_amount ON order_discount TYPE float PERMISSIONS FULL;
DEFINE FIELD applied_by ON order_discount TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD applied_rate ON order_discount TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON order_discount TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD auth_method ON order_discount TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD base_amount ON order_discount TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD created_at ON order_discount TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD discount ON order_discount TYPE record<discount> PERMISSIONS FULL;
DEFINE FIELD line_allocations ON order_discount TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD name ON order_discount TYPE string PERMISSIONS FULL;
DEFINE FIELD order ON order_discount TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD order_items ON order_discount TYPE array<record<order_item>> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD order_items.* ON order_discount TYPE record<order_item> PERMISSIONS FULL;
DEFINE FIELD reason ON order_discount TYPE none | record<discount_reason> | null PERMISSIONS FULL;
DEFINE FIELD reason_text ON order_discount TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD removed_at ON order_discount TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD removed_by ON order_discount TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD scope ON order_discount TYPE string PERMISSIONS FULL;
DEFINE FIELD tax_treatment ON order_discount TYPE string DEFAULT 'tax_before_discount' PERMISSIONS FULL;
DEFINE FIELD value_type ON order_discount TYPE string PERMISSIONS FULL;

DEFINE INDEX od_order ON order_discount FIELDS order;
DEFINE INDEX od_order_active ON order_discount FIELDS order, removed_at;


-- ------------------------------
-- TABLE: order_extras
-- ------------------------------

DEFINE TABLE order_extras TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD created_at ON order_extras TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD name ON order_extras TYPE string PERMISSIONS FULL;
DEFINE FIELD `value` ON order_extras TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_item
-- ------------------------------

DEFINE TABLE order_item TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD category ON order_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD category_id ON order_item TYPE none | record<category> | null | string PERMISSIONS FULL;
DEFINE FIELD comments ON order_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD cost ON order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD created_at ON order_item TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON order_item TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD current_sequence ON order_item TYPE none | int | null DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD deleted_at ON order_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD discount ON order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD is_addition ON order_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD is_refunded ON order_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD is_suspended ON order_item TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD item ON order_item TYPE none | record<menu_item> | null PERMISSIONS FULL;
DEFINE FIELD level ON order_item TYPE int PERMISSIONS FULL;
DEFINE FIELD menu ON order_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD modifiers ON order_item TYPE any PERMISSIONS FULL;
DEFINE FIELD order ON order_item TYPE none | record<order> | null PERMISSIONS FULL;
DEFINE FIELD original_price ON order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD position ON order_item TYPE int PERMISSIONS FULL;
DEFINE FIELD price ON order_item TYPE float PERMISSIONS FULL;
DEFINE FIELD quantity ON order_item TYPE float PERMISSIONS FULL;
DEFINE FIELD seat ON order_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD service_charges ON order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tax ON order_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD tax_mode ON order_item TYPE string DEFAULT 'exclusive' ASSERT $value INSIDE ['exclusive', 'inclusive'] PERMISSIONS FULL;
DEFINE FIELD taxes ON order_item TYPE none | array<record<tax>> | null PERMISSIONS FULL;
DEFINE FIELD taxes.* ON order_item TYPE record<tax> PERMISSIONS FULL;
DEFINE FIELD updated_at ON order_item TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD workflow ON order_item TYPE none | record<workflow> | null PERMISSIONS FULL;
DEFINE FIELD workflow_status ON order_item TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX oi_order ON order_item FIELDS order;


-- ------------------------------
-- TABLE: order_item_kitchen
-- ------------------------------

DEFINE TABLE order_item_kitchen TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD activated_at ON order_item_kitchen TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD completed_at ON order_item_kitchen TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD completed_by ON order_item_kitchen TYPE none | array<record<user>> | null DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD completed_by.* ON order_item_kitchen TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD created_at ON order_item_kitchen TYPE datetime PERMISSIONS FULL;
DEFINE FIELD is_terminal ON order_item_kitchen TYPE none | bool | null DEFAULT false PERMISSIONS FULL;
DEFINE FIELD kitchen ON order_item_kitchen TYPE record<kitchen> PERMISSIONS FULL;
DEFINE FIELD order_item ON order_item_kitchen TYPE record<order_item> PERMISSIONS FULL;
DEFINE FIELD `sequence` ON order_item_kitchen TYPE none | int | null DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD stage ON order_item_kitchen TYPE none | record<workflow_stage> | null PERMISSIONS FULL;
DEFINE FIELD stage_name ON order_item_kitchen TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD started_at ON order_item_kitchen TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD status ON order_item_kitchen TYPE none | string | null DEFAULT 'pending' PERMISSIONS FULL;
DEFINE FIELD user ON order_item_kitchen TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD workflow ON order_item_kitchen TYPE none | record<workflow> | null PERMISSIONS FULL;

DEFINE INDEX oik_kitchen_status ON order_item_kitchen FIELDS kitchen, status;
DEFINE INDEX oik_order_item ON order_item_kitchen FIELDS order_item;


-- ------------------------------
-- TABLE: order_merge
-- ------------------------------

DEFINE TABLE order_merge TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD created_at ON order_merge TYPE datetime PERMISSIONS FULL;
DEFINE FIELD created_by ON order_merge TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD new_items ON order_merge TYPE any PERMISSIONS FULL;
DEFINE FIELD new_order ON order_merge TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD old_items ON order_merge TYPE any PERMISSIONS FULL;
DEFINE FIELD old_orders ON order_merge TYPE array<record<order>> PERMISSIONS FULL;
DEFINE FIELD old_orders.* ON order_merge TYPE record<order> PERMISSIONS FULL;

DEFINE INDEX om_new_order ON order_merge FIELDS new_order;


-- ------------------------------
-- TABLE: order_meta
-- ------------------------------

DEFINE TABLE order_meta TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD name ON order_meta TYPE string PERMISSIONS FULL;
DEFINE FIELD `value` ON order_meta PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_number_seq
-- ------------------------------

DEFINE TABLE order_number_seq TYPE NORMAL SCHEMAFULL PERMISSIONS FULL;

DEFINE FIELD `value` ON order_number_seq TYPE int DEFAULT 0 PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_payment
-- ------------------------------

DEFINE TABLE order_payment TYPE ANY SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD amount ON order_payment TYPE float PERMISSIONS FULL;
DEFINE FIELD comments ON order_payment TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payable ON order_payment TYPE float PERMISSIONS FULL;
DEFINE FIELD payment_type ON order_payment TYPE record<payment_type> PERMISSIONS FULL;
DEFINE FIELD points_spent ON order_payment TYPE none | int | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_print
-- ------------------------------

DEFINE TABLE order_print TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD is_duplicate ON order_print TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD is_override ON order_print TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD order ON order_print TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD print_type ON order_print TYPE string ASSERT $value INSIDE ['temp', 'final'] PERMISSIONS FULL;
DEFINE FIELD printed_at ON order_print TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD printed_by ON order_print TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX order_print_order_type ON order_print FIELDS order, print_type;


-- ------------------------------
-- TABLE: order_refund
-- ------------------------------

DEFINE TABLE order_refund TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD created_at ON order_refund TYPE datetime PERMISSIONS FULL;
DEFINE FIELD items ON order_refund TYPE array<record<order_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON order_refund TYPE record<order_item> PERMISSIONS FULL;
DEFINE FIELD logged_in_user ON order_refund TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD manager ON order_refund TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD order ON order_refund TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD reason ON order_refund TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX or_order ON order_refund FIELDS order;


-- ------------------------------
-- TABLE: order_split
-- ------------------------------

DEFINE TABLE order_split TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD created_at ON order_split TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON order_split TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD new_items ON order_split TYPE any PERMISSIONS FULL;
DEFINE FIELD new_orders ON order_split TYPE array<record<order>> PERMISSIONS FULL;
DEFINE FIELD new_orders.* ON order_split TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD old_items ON order_split TYPE any PERMISSIONS FULL;
DEFINE FIELD old_order ON order_split TYPE record<order> PERMISSIONS FULL;

DEFINE INDEX os_old_order ON order_split FIELDS old_order;


-- ------------------------------
-- TABLE: order_tax
-- ------------------------------

DEFINE TABLE order_tax TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD amount ON order_tax TYPE float PERMISSIONS FULL;
DEFINE FIELD order ON order_tax TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD tax ON order_tax TYPE record<tax> PERMISSIONS FULL;

DEFINE INDEX order_tax_unique ON order_tax FIELDS order, tax UNIQUE;


-- ------------------------------
-- TABLE: order_type
-- ------------------------------

DEFINE TABLE order_type TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allow_service_charges ON order_type TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD branch_id ON order_type TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON order_type TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON order_type TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON order_type TYPE int PERMISSIONS FULL;



-- ------------------------------
-- TABLE: order_void
-- ------------------------------

DEFINE TABLE order_void TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD comments ON order_void TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON order_void TYPE datetime PERMISSIONS FULL;
DEFINE FIELD deleted_by ON order_void TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD items ON order_void TYPE array<record<order_item>> PERMISSIONS FULL;
DEFINE FIELD items.* ON order_void TYPE record<order_item> PERMISSIONS FULL;
DEFINE FIELD logged_in_user ON order_void TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD order ON order_void TYPE none | record<order> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON order_void TYPE float PERMISSIONS FULL;
DEFINE FIELD reason ON order_void TYPE string PERMISSIONS FULL;

DEFINE INDEX ov_created_at ON order_void FIELDS created_at;
DEFINE INDEX ov_order ON order_void FIELDS order;


-- ------------------------------
-- TABLE: payment_type
-- ------------------------------

DEFINE TABLE payment_type TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD branch_id ON payment_type TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD credentials_updated_at ON payment_type TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON payment_type TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD discounts ON payment_type TYPE none | array<record<discount>> | null PERMISSIONS FULL;
DEFINE FIELD discounts.* ON payment_type TYPE record<discount> PERMISSIONS FULL;
DEFINE FIELD gateway ON payment_type TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD gateway_config ON payment_type TYPE none | record<payment_type_gateway_config> | null PERMISSIONS FULL;
DEFINE FIELD gateway_config_encrypted ON payment_type TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD gateway_mode ON payment_type TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD has_discount ON payment_type TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD name ON payment_type TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON payment_type TYPE int PERMISSIONS FULL;
DEFINE FIELD tax ON payment_type TYPE none | record<tax> | null PERMISSIONS FULL;
DEFINE FIELD type ON payment_type TYPE string PERMISSIONS FULL;
DEFINE FIELD points_per_currency_unit ON payment_type TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD min_redeem_points ON payment_type TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD max_redeem_points ON payment_type TYPE none | int | null PERMISSIONS FULL;


DEFINE EVENT audit_payment_type_update ON payment_type WHEN $event == 'UPDATE' OR $event == 'CREATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: type::string($event), table_name: 'payment_type', record_id: type::string($after.id), changed_fields: object::keys($after) ?? [], source: 'surreal-event' } };

-- ------------------------------
-- TABLE: payment_type_gateway_config
-- ------------------------------

DEFINE TABLE payment_type_gateway_config TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD client_id ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD client_secret ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD integrity_salt ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD merchant_id ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD public_key ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD secret_key ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD webhook_secret ON payment_type_gateway_config TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: payment_webhook
-- ------------------------------

DEFINE TABLE payment_webhook TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON payment_webhook TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD data ON payment_webhook TYPE any PERMISSIONS FULL;
DEFINE FIELD gateway ON payment_webhook TYPE string PERMISSIONS FULL;
DEFINE FIELD key ON payment_webhook TYPE string PERMISSIONS FULL;

DEFINE INDEX payment_webhook_key_gateway ON payment_webhook FIELDS key, gateway UNIQUE;


-- ------------------------------
-- TABLE: payroll_period
-- ------------------------------

DEFINE TABLE payroll_period TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD closed_at ON payroll_period TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD end_date ON payroll_period TYPE datetime PERMISSIONS FULL;
DEFINE FIELD locked_at ON payroll_period TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD locked_by ON payroll_period TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD name ON payroll_period TYPE string PERMISSIONS FULL;
DEFINE FIELD paid_at ON payroll_period TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD period_type ON payroll_period TYPE string DEFAULT 'weekly' PERMISSIONS FULL;
DEFINE FIELD start_date ON payroll_period TYPE datetime PERMISSIONS FULL;
DEFINE FIELD status ON payroll_period TYPE string DEFAULT 'open' PERMISSIONS FULL;

DEFINE INDEX pp_dates ON payroll_period FIELDS start_date, end_date;


-- ------------------------------
-- TABLE: payroll_run
-- ------------------------------

DEFINE TABLE payroll_run TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON payroll_run TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON payroll_run TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD generated_at ON payroll_run TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD generated_by ON payroll_run TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD notes ON payroll_run TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payroll_period ON payroll_run TYPE record<payroll_period> PERMISSIONS FULL;
DEFINE FIELD run_number ON payroll_run TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD status ON payroll_run TYPE string DEFAULT 'draft' PERMISSIONS FULL;

DEFINE INDEX pr_period ON payroll_run FIELDS payroll_period;

DEFINE EVENT audit_payroll_run_update ON payroll_run WHEN $event == 'CREATE' OR $event == 'UPDATE' OR $event == 'DELETE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: type::string($event), table_name: 'payroll_run', record_id: type::string(IF $event == 'DELETE' { $before.id } ELSE { $after.id }), changed_fields: (IF $event == 'DELETE' { [] } ELSE { object::keys($after) ?? [] }), source: 'surreal-event' } };

-- ------------------------------
-- TABLE: payroll_snapshot
-- ------------------------------

DEFINE TABLE payroll_snapshot TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD adjustments ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD bonuses ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD calculated_at ON payroll_snapshot TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD calculation_version ON payroll_snapshot TYPE string DEFAULT '1.0.0' PERMISSIONS FULL;
DEFINE FIELD deductions ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD double_time_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD employee ON payroll_snapshot TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD expected_work_days ON payroll_snapshot TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD gross_pay ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD holiday_premium_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD is_overridden ON payroll_snapshot TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD net_pay ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD night_premium_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD overridden_at ON payroll_snapshot TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD overridden_by ON payroll_snapshot TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD override_note ON payroll_snapshot TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD overtime_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD overtime_pay ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD paid_days ON payroll_snapshot TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD pay_profile_id ON payroll_snapshot TYPE none | record<employee_pay_profile> | null PERMISSIONS FULL;
DEFINE FIELD pay_type ON payroll_snapshot TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payroll_run ON payroll_snapshot TYPE record<payroll_run> PERMISSIONS FULL;
DEFINE FIELD premium_pay ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD regular_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD regular_pay ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD rule_applications ON payroll_snapshot TYPE any DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD tips ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD unpaid_leave_days ON payroll_snapshot TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD weekend_premium_hours ON payroll_snapshot TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX ps_employee ON payroll_snapshot FIELDS employee;
DEFINE INDEX ps_run ON payroll_snapshot FIELDS payroll_run;


-- ------------------------------
-- TABLE: position
-- ------------------------------

DEFINE TABLE position TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD code ON position TYPE string PERMISSIONS FULL;
DEFINE FIELD default_cost_center ON position TYPE none | record<cost_center> | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON position TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD department ON position TYPE none | record<department> | null PERMISSIONS FULL;
DEFINE FIELD is_active ON position TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON position TYPE string PERMISSIONS FULL;

DEFINE INDEX pos_code ON position FIELDS code UNIQUE;


-- ------------------------------
-- TABLE: printer
-- ------------------------------

DEFINE TABLE printer TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD command_set ON printer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON printer TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD ip_address ON printer TYPE string | null | none PERMISSIONS FULL;
DEFINE FIELD name ON printer TYPE string PERMISSIONS FULL;
DEFINE FIELD paper_width_mm ON printer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD pid ON printer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD port ON printer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD print_mode ON printer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD prints ON printer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD priority ON printer TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD type ON printer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD vid ON printer TYPE none | string | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: production_batch
-- ------------------------------

DEFINE TABLE production_batch TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD batch_number ON production_batch TYPE string PERMISSIONS FULL;
DEFINE FIELD completed_at ON production_batch TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD cost_allocation ON production_batch TYPE string DEFAULT 'yield' ASSERT $value INSIDE ['yield', 'value'] PERMISSIONS FULL;
DEFINE FIELD created_at ON production_batch TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON production_batch TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD location ON production_batch TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD notes ON production_batch TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD produced_qty ON production_batch TYPE float PERMISSIONS FULL;
DEFINE FIELD recipe ON production_batch TYPE record<recipe> PERMISSIONS FULL;
DEFINE FIELD scale_factor ON production_batch TYPE float PERMISSIONS FULL;
DEFINE FIELD status ON production_batch TYPE string DEFAULT 'completed' ASSERT $value INSIDE ['completed', 'voided'] PERMISSIONS FULL;
DEFINE FIELD store ON production_batch TYPE record<inventory_store> PERMISSIONS FULL;
DEFINE FIELD total_input_cost ON production_batch TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD total_output_cost ON production_batch TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD yield_loss_percent ON production_batch TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX pb_store_date ON production_batch FIELDS store, created_at;


-- ------------------------------
-- TABLE: production_batch_input
-- ------------------------------

DEFINE TABLE production_batch_input TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD batch ON production_batch_input TYPE record<production_batch> PERMISSIONS FULL;
DEFINE FIELD item ON production_batch_input TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD location ON production_batch_input TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON production_batch_input TYPE float PERMISSIONS FULL;
DEFINE FIELD store ON production_batch_input TYPE record<inventory_store> PERMISSIONS FULL;
DEFINE FIELD total_cost ON production_batch_input TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD unit_cost ON production_batch_input TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX pbi_item_store ON production_batch_input FIELDS item, store;


-- ------------------------------
-- TABLE: production_batch_output
-- ------------------------------

DEFINE TABLE production_batch_output TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD allocated_cost ON production_batch_output TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD batch ON production_batch_output TYPE record<production_batch> PERMISSIONS FULL;
DEFINE FIELD disposition ON production_batch_output TYPE string DEFAULT 'inventory' ASSERT $value INSIDE ['inventory', 'waste'] PERMISSIONS FULL;
DEFINE FIELD item ON production_batch_output TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD ledger_waste_item ON production_batch_output TYPE none | record<inventory_item_waste_item> | null PERMISSIONS FULL;
DEFINE FIELD location ON production_batch_output TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD quantity ON production_batch_output TYPE float PERMISSIONS FULL;
DEFINE FIELD store ON production_batch_output TYPE record<inventory_store> PERMISSIONS FULL;
DEFINE FIELD unit_cost ON production_batch_output TYPE float DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD yield_percent ON production_batch_output TYPE float DEFAULT 0 PERMISSIONS FULL;

DEFINE INDEX pbo_item_store ON production_batch_output FIELDS item, store;


-- ------------------------------
-- TABLE: public_holiday
-- ------------------------------

DEFINE TABLE public_holiday TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD country_code ON public_holiday TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD date ON public_holiday TYPE datetime PERMISSIONS FULL;
DEFINE FIELD deleted_at ON public_holiday TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD is_active ON public_holiday TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD is_recurring ON public_holiday TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD labor_policy ON public_holiday TYPE none | record<labor_policy> | null PERMISSIONS FULL;
DEFINE FIELD name ON public_holiday TYPE string PERMISSIONS FULL;
DEFINE FIELD recurrence_rule ON public_holiday TYPE any PERMISSIONS FULL;

DEFINE INDEX ph_date ON public_holiday FIELDS date;


-- ------------------------------
-- TABLE: recipe
-- ------------------------------

DEFINE TABLE recipe TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD base_batch_qty ON recipe TYPE float DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD code ON recipe TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD cost_allocation ON recipe TYPE string DEFAULT 'yield' ASSERT $value INSIDE ['yield', 'value'] PERMISSIONS FULL;
DEFINE FIELD created_at ON recipe TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON recipe TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD is_active ON recipe TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON recipe TYPE string PERMISSIONS FULL;
DEFINE FIELD notes ON recipe TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD primary_output ON recipe TYPE none | record<recipe_output> | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: recipe_item
-- ------------------------------

DEFINE TABLE recipe_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD item ON recipe_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD quantity ON recipe_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON recipe_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON recipe_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON recipe_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD recipe ON recipe_item TYPE record<recipe> PERMISSIONS FULL;
DEFINE FIELD sort_order ON recipe_item TYPE int DEFAULT 0 PERMISSIONS FULL;



-- ------------------------------
-- TABLE: recipe_output
-- ------------------------------

DEFINE TABLE recipe_output TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD disposition ON recipe_output TYPE string DEFAULT 'inventory' ASSERT $value INSIDE ['inventory', 'waste'] PERMISSIONS FULL;
DEFINE FIELD is_primary ON recipe_output TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD item ON recipe_output TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD recipe ON recipe_output TYPE record<recipe> PERMISSIONS FULL;
DEFINE FIELD sort_order ON recipe_output TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD value_weight ON recipe_output TYPE float DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD yield_percent ON recipe_output TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: revoked_session
-- ------------------------------

DEFINE TABLE revoked_session TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD expires_at ON revoked_session TYPE datetime PERMISSIONS FULL;
DEFINE FIELD jti ON revoked_session TYPE string PERMISSIONS FULL;
DEFINE FIELD revoked_at ON revoked_session TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

DEFINE INDEX revoked_session_expires_at ON revoked_session FIELDS expires_at;
DEFINE INDEX revoked_session_jti ON revoked_session FIELDS jti UNIQUE;


-- ------------------------------
-- TABLE: role_discount_policy
-- ------------------------------

DEFINE TABLE role_discount_policy TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD allowed_categories ON role_discount_policy TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD allowed_categories.* ON role_discount_policy TYPE string PERMISSIONS FULL;
DEFINE FIELD can_apply_manual ON role_discount_policy TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD can_override_approval ON role_discount_policy TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD max_fixed_amount ON role_discount_policy TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD max_percent ON role_discount_policy TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD user_role ON role_discount_policy TYPE record<user_role> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: schedule_template
-- ------------------------------

DEFINE TABLE schedule_template TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD break_minutes ON schedule_template TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD cost_center ON schedule_template TYPE none | record<cost_center> | null PERMISSIONS FULL;
DEFINE FIELD days_of_week ON schedule_template TYPE array<int> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD days_of_week.* ON schedule_template TYPE int PERMISSIONS FULL;
DEFINE FIELD deleted_at ON schedule_template TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD department ON schedule_template TYPE none | record<department> | null PERMISSIONS FULL;
DEFINE FIELD end_time ON schedule_template TYPE string PERMISSIONS FULL;
DEFINE FIELD is_active ON schedule_template TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON schedule_template TYPE string PERMISSIONS FULL;
DEFINE FIELD position ON schedule_template TYPE none | record<position> | null PERMISSIONS FULL;
DEFINE FIELD shift_template ON schedule_template TYPE none | record<shift> | null PERMISSIONS FULL;
DEFINE FIELD start_time ON schedule_template TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: scheduled_shift
-- ------------------------------

DEFINE TABLE scheduled_shift TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD cost_center ON scheduled_shift TYPE none | record<cost_center> | null PERMISSIONS FULL;
DEFINE FIELD department ON scheduled_shift TYPE none | record<department> | null PERMISSIONS FULL;
DEFINE FIELD employee ON scheduled_shift TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD end_at ON scheduled_shift TYPE datetime PERMISSIONS FULL;
DEFINE FIELD notes ON scheduled_shift TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD position ON scheduled_shift TYPE none | record<position> | null PERMISSIONS FULL;
DEFINE FIELD shift_template ON scheduled_shift TYPE none | record<shift> | null PERMISSIONS FULL;
DEFINE FIELD start_at ON scheduled_shift TYPE datetime PERMISSIONS FULL;
DEFINE FIELD status ON scheduled_shift TYPE string DEFAULT 'scheduled' PERMISSIONS FULL;
DEFINE FIELD work_schedule ON scheduled_shift TYPE none | record<work_schedule> | null PERMISSIONS FULL;

DEFINE INDEX ss_employee_start ON scheduled_shift FIELDS employee, start_at;
DEFINE INDEX ss_schedule ON scheduled_shift FIELDS work_schedule;


-- ------------------------------
-- TABLE: security_alert_rules
-- ------------------------------

DEFINE TABLE security_alert_rules TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON security_alert_rules TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD description ON security_alert_rules TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD enabled ON security_alert_rules TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD name ON security_alert_rules TYPE string PERMISSIONS FULL;
DEFINE FIELD rule_type ON security_alert_rules TYPE string PERMISSIONS FULL;
DEFINE FIELD severity ON security_alert_rules TYPE string DEFAULT 'warning' PERMISSIONS FULL;
DEFINE FIELD threshold ON security_alert_rules TYPE none | int | null PERMISSIONS FULL;
DEFINE FIELD window_minutes ON security_alert_rules TYPE none | int | null PERMISSIONS FULL;

DEFINE INDEX security_alert_rules_enabled ON security_alert_rules FIELDS enabled;
DEFINE INDEX security_alert_rules_type ON security_alert_rules FIELDS rule_type;


-- ------------------------------
-- TABLE: security_alerts
-- ------------------------------

DEFINE TABLE security_alerts TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD acknowledged_at ON security_alerts TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD acknowledged_by ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD actor_id ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD actor_login ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD actor_roles ON security_alerts TYPE array<string> DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD actor_roles.* ON security_alerts TYPE string PERMISSIONS FULL;
DEFINE FIELD count ON security_alerts TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD details ON security_alerts TYPE any PERMISSIONS FULL;
DEFINE FIELD emitted_at ON security_alerts TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD resolution_notes ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD rule_id ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD rule_name ON security_alerts TYPE string PERMISSIONS FULL;
DEFINE FIELD rule_type ON security_alerts TYPE string PERMISSIONS FULL;
DEFINE FIELD severity ON security_alerts TYPE string PERMISSIONS FULL;
DEFINE FIELD source_ip ON security_alerts TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON security_alerts TYPE string DEFAULT 'open' PERMISSIONS FULL;

DEFINE INDEX security_alerts_actor ON security_alerts FIELDS actor_id;
DEFINE INDEX security_alerts_emitted_at ON security_alerts FIELDS emitted_at;
DEFINE INDEX security_alerts_rule ON security_alerts FIELDS rule_id;
DEFINE INDEX security_alerts_severity ON security_alerts FIELDS severity;
DEFINE INDEX security_alerts_status ON security_alerts FIELDS status;


-- ------------------------------
-- TABLE: self_order_checkout
-- ------------------------------

DEFINE TABLE self_order_checkout TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: self_order_table
-- ------------------------------

DEFINE TABLE self_order_table TYPE ANY SCHEMALESS PERMISSIONS NONE;


DEFINE INDEX self_order_table_token ON self_order_table FIELDS token UNIQUE;


-- ------------------------------
-- TABLE: setting
-- ------------------------------

DEFINE TABLE setting TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD is_global ON setting TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD key ON setting TYPE string PERMISSIONS FULL;
DEFINE FIELD user ON setting TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD values ON setting TYPE any PERMISSIONS FULL;

DEFINE INDEX setting_key_global ON setting FIELDS key, is_global;


-- ------------------------------
-- TABLE: shift
-- ------------------------------

DEFINE TABLE shift TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD deleted_at ON shift TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD end_time ON shift TYPE string PERMISSIONS FULL;
DEFINE FIELD ends_next_day ON shift TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD name ON shift TYPE string PERMISSIONS FULL;
DEFINE FIELD start_time ON shift TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: shift_swap_request
-- ------------------------------

DEFINE TABLE shift_swap_request TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON shift_swap_request TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON shift_swap_request TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD auth_permission ON shift_swap_request TYPE none | record<auth_permission> | null PERMISSIONS FULL;
DEFINE FIELD proposed_shift ON shift_swap_request TYPE none | record<scheduled_shift> | null PERMISSIONS FULL;
DEFINE FIELD requesting_employee ON shift_swap_request TYPE record<employee> PERMISSIONS FULL;
DEFINE FIELD scheduled_shift ON shift_swap_request TYPE record<scheduled_shift> PERMISSIONS FULL;
DEFINE FIELD status ON shift_swap_request TYPE string DEFAULT 'pending' PERMISSIONS FULL;
DEFINE FIELD target_employee ON shift_swap_request TYPE none | record<employee> | null PERMISSIONS FULL;



-- ------------------------------
-- TABLE: stock_transfer
-- ------------------------------

DEFINE TABLE stock_transfer TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_at ON stock_transfer TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON stock_transfer TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD cancelled_at ON stock_transfer TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cancelled_by ON stock_transfer TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON stock_transfer TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON stock_transfer TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD from_kitchen ON stock_transfer TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD from_location ON stock_transfer TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD from_store ON stock_transfer TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD notes ON stock_transfer TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD posted_at ON stock_transfer TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD posted_by ON stock_transfer TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD status ON stock_transfer TYPE string DEFAULT 'posted' PERMISSIONS FULL;
DEFINE FIELD to_kitchen ON stock_transfer TYPE none | record<kitchen> | null PERMISSIONS FULL;
DEFINE FIELD to_location ON stock_transfer TYPE none | record<inventory_location> | null PERMISSIONS FULL;
DEFINE FIELD to_store ON stock_transfer TYPE none | record<inventory_store> | null PERMISSIONS FULL;
DEFINE FIELD voided_at ON stock_transfer TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD voided_by ON stock_transfer TYPE none | record<user> | null PERMISSIONS FULL;

DEFINE INDEX st_created_at ON stock_transfer FIELDS created_at;
DEFINE INDEX st_from_location ON stock_transfer FIELDS from_location;
DEFINE INDEX st_status_created_at ON stock_transfer FIELDS status, created_at;
DEFINE INDEX st_to_location ON stock_transfer FIELDS to_location;


-- ------------------------------
-- TABLE: stock_transfer_item
-- ------------------------------

DEFINE TABLE stock_transfer_item TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD item ON stock_transfer_item TYPE record<inventory_item> PERMISSIONS FULL;
DEFINE FIELD quantity ON stock_transfer_item TYPE float PERMISSIONS FULL;
DEFINE FIELD entered_price ON stock_transfer_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_quantity ON stock_transfer_item TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD entered_uom ON stock_transfer_item TYPE none | string | null PERMISSIONS FULL;

DEFINE FIELD transfer ON stock_transfer_item TYPE record<stock_transfer> PERMISSIONS FULL;

DEFINE INDEX sti_item ON stock_transfer_item FIELDS item;
DEFINE INDEX sti_transfer ON stock_transfer_item FIELDS transfer;


-- ------------------------------
-- TABLE: sync_accepted_operation
-- ------------------------------

DEFINE TABLE sync_accepted_operation TYPE ANY SCHEMALESS PERMISSIONS NONE;


DEFINE INDEX sync_accepted_operation_id ON sync_accepted_operation FIELDS operation_id UNIQUE;


-- ------------------------------
-- TABLE: sync_branch
-- ------------------------------

DEFINE TABLE sync_branch TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD active ON sync_branch TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD client_id ON sync_branch TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON sync_branch TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD name ON sync_branch TYPE string PERMISSIONS FULL;
DEFINE FIELD updated_at ON sync_branch TYPE none | datetime | null PERMISSIONS FULL;

DEFINE INDEX sync_branch_client_id ON sync_branch FIELDS client_id UNIQUE;


-- ------------------------------
-- TABLE: sync_catalog_down_cursor
-- ------------------------------

DEFINE TABLE sync_catalog_down_cursor TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_cloud_cursor
-- ------------------------------

DEFINE TABLE sync_cloud_cursor TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_conflict
-- ------------------------------

DEFINE TABLE sync_conflict TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_cursor
-- ------------------------------

DEFINE TABLE sync_cursor TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_event
-- ------------------------------

DEFINE TABLE sync_event TYPE ANY SCHEMALESS PERMISSIONS NONE;


DEFINE INDEX sync_event_event_id ON sync_event FIELDS event_id UNIQUE;


-- ------------------------------
-- TABLE: sync_event_seq
-- ------------------------------

DEFINE TABLE sync_event_seq TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_number_counter
-- ------------------------------

DEFINE TABLE sync_number_counter TYPE ANY SCHEMALESS PERMISSIONS NONE;




-- ------------------------------
-- TABLE: sync_number_reservation
-- ------------------------------

DEFINE TABLE sync_number_reservation TYPE ANY SCHEMALESS PERMISSIONS NONE;


DEFINE INDEX sync_number_reservation_id ON sync_number_reservation FIELDS reservation_id UNIQUE;


-- ------------------------------
-- TABLE: sync_terminal
-- ------------------------------

DEFINE TABLE sync_terminal TYPE ANY SCHEMALESS PERMISSIONS NONE;


DEFINE INDEX sync_terminal_terminal_id ON sync_terminal FIELDS terminal_id UNIQUE;


-- ------------------------------
-- TABLE: tax
-- ------------------------------

DEFINE TABLE tax TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD branch_id ON tax TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON tax TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON tax TYPE string PERMISSIONS FULL;
DEFINE FIELD priority ON tax TYPE int PERMISSIONS FULL;
DEFINE FIELD rate ON tax TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: time_entry
-- ------------------------------

DEFINE TABLE time_entry TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD approval_status ON time_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD approved_at ON time_entry TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD approved_by ON time_entry TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD attendance_status ON time_entry TYPE string DEFAULT 'present' PERMISSIONS FULL;
DEFINE FIELD clock_in ON time_entry TYPE datetime PERMISSIONS FULL;
DEFINE FIELD clock_out ON time_entry TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD duration_seconds ON time_entry VALUE (IF $after.clock_out != NONE { time::unix($after.clock_out) - time::unix($after.clock_in) } ELSE { NONE }) PERMISSIONS FULL;
DEFINE FIELD early_leave_minutes ON time_entry TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD employee ON time_entry TYPE none | record<employee> | null PERMISSIONS FULL;
DEFINE FIELD late_minutes ON time_entry TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD notes ON time_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD original_time_entry ON time_entry TYPE none | record<time_entry> | null PERMISSIONS FULL;
DEFINE FIELD platform ON time_entry TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD scheduled_shift ON time_entry TYPE none | record<scheduled_shift> | null PERMISSIONS FULL;
DEFINE FIELD shift_template ON time_entry TYPE none | record<shift> | null PERMISSIONS FULL;
DEFINE FIELD source ON time_entry TYPE string DEFAULT 'clock' PERMISSIONS FULL;
DEFINE FIELD user ON time_entry TYPE record<user> PERMISSIONS FULL;

DEFINE INDEX te_clock_in ON time_entry FIELDS clock_in;
DEFINE INDEX te_employee_clock_in ON time_entry FIELDS employee, clock_in;
DEFINE INDEX te_user_clock_out ON time_entry FIELDS user, clock_out;


-- ------------------------------
-- TABLE: time_entry_break
-- ------------------------------

DEFINE TABLE time_entry_break TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD approved_by ON time_entry_break TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD break_type ON time_entry_break TYPE string DEFAULT 'unpaid' PERMISSIONS FULL;
DEFINE FIELD duration_seconds ON time_entry_break VALUE (IF $after.end_at != NONE { time::unix($after.end_at) - time::unix($after.start_at) } ELSE { NONE }) PERMISSIONS FULL;
DEFINE FIELD end_at ON time_entry_break TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD missed ON time_entry_break TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD start_at ON time_entry_break TYPE datetime PERMISSIONS FULL;
DEFINE FIELD time_entry ON time_entry_break TYPE record<time_entry> PERMISSIONS FULL;

DEFINE INDEX teb_time_entry ON time_entry_break FIELDS time_entry;


-- ------------------------------
-- TABLE: tip_distribution
-- ------------------------------

DEFINE TABLE tip_distribution TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD created_at ON tip_distribution TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON tip_distribution TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD from_at ON tip_distribution TYPE datetime PERMISSIONS FULL;
DEFINE FIELD shift ON tip_distribution TYPE record<shift> PERMISSIONS FULL;
DEFINE FIELD to_at ON tip_distribution TYPE datetime PERMISSIONS FULL;
DEFINE FIELD total_tips ON tip_distribution TYPE float PERMISSIONS FULL;
DEFINE FIELD users ON tip_distribution TYPE array<record<tip_distribution_user_share>> PERMISSIONS FULL;
DEFINE FIELD users.* ON tip_distribution TYPE record<tip_distribution_user_share> PERMISSIONS FULL;



-- ------------------------------
-- TABLE: tip_distribution_user_share
-- ------------------------------

DEFINE TABLE tip_distribution_user_share TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD amount ON tip_distribution_user_share TYPE float PERMISSIONS FULL;
DEFINE FIELD user ON tip_distribution_user_share TYPE none | record<user> | string | null PERMISSIONS FULL;
DEFINE FIELD weight ON tip_distribution_user_share TYPE float PERMISSIONS FULL;



-- ------------------------------
-- TABLE: tracking
-- ------------------------------

DEFINE TABLE tracking TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD auth_method ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD coords ON tracking TYPE none | object | null PERMISSIONS FULL;
DEFINE FIELD created_at ON tracking TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD manager ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD manager_role ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD module ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD page ON tracking TYPE string PERMISSIONS FULL;
DEFINE FIELD payload ON tracking TYPE any PERMISSIONS FULL;
DEFINE FIELD resolution ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD user ON tracking TYPE string PERMISSIONS FULL;
DEFINE FIELD user_agent ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD user_role ON tracking TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD user_shift ON tracking TYPE none | string | null PERMISSIONS FULL;

DEFINE INDEX tracking_created_at ON tracking FIELDS created_at;
DEFINE INDEX tracking_module_created_at ON tracking FIELDS module, created_at;


-- ------------------------------
-- TABLE: user
-- ------------------------------

DEFINE TABLE user TYPE ANY SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD branch_ids ON user TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD branch_ids.* ON user TYPE string PERMISSIONS FULL;
DEFINE FIELD deleted_at ON user TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD email ON user TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD first_name ON user TYPE string PERMISSIONS FULL;
DEFINE FIELD last_name ON user TYPE string PERMISSIONS FULL;
DEFINE FIELD login ON user TYPE string PERMISSIONS FULL;
DEFINE FIELD phone ON user TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD whatsapp ON user TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD login_method ON user TYPE none | string | null DEFAULT pin PERMISSIONS FULL;
DEFINE FIELD password ON user TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD roles ON user TYPE array<string> PERMISSIONS FULL;
DEFINE FIELD roles.* ON user TYPE string PERMISSIONS FULL;
DEFINE FIELD user_role ON user TYPE none | record<user_role> | null PERMISSIONS FULL;
DEFINE FIELD user_shift ON user TYPE none | record<shift> | null PERMISSIONS FULL;


DEFINE EVENT audit_user_create ON user WHEN $event == 'CREATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: 'create', table_name: 'user', record_id: type::string($after.id), changed_fields: [], source: 'surreal-event' } };
DEFINE EVENT audit_user_delete ON user WHEN $event == 'DELETE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: 'delete', table_name: 'user', record_id: type::string($before.id), changed_fields: [], source: 'surreal-event' } };
DEFINE EVENT audit_user_update ON user WHEN $event == 'UPDATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: 'update', table_name: 'user', record_id: type::string($after.id), changed_fields: object::keys($after) ?? [], source: 'surreal-event' } };

-- ------------------------------
-- TABLE: user_role
-- ------------------------------

DEFINE TABLE user_role TYPE ANY SCHEMALESS PERMISSIONS NONE;

DEFINE FIELD deleted_at ON user_role TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON user_role TYPE string PERMISSIONS FULL;
DEFINE FIELD roles ON user_role TYPE array<string> PERMISSIONS FULL;
DEFINE FIELD roles.* ON user_role TYPE string PERMISSIONS FULL;


DEFINE EVENT audit_user_role_create ON user_role WHEN $event == 'CREATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: 'create', table_name: 'user_role', record_id: type::string($after.id), changed_fields: [], source: 'surreal-event' } };
DEFINE EVENT audit_user_role_update ON user_role WHEN $event == 'UPDATE' THEN { CREATE audit_log CONTENT { actor_id: (IF $auth = NONE OR $auth.sub = NONE { NONE } ELSE { type::string($auth.sub) }), actor_login: (IF $auth = NONE { NONE } ELSE { $auth.login }), actor_roles: (IF $auth = NONE OR $auth.roles = NONE { [] } ELSE { $auth.roles }), action: 'update', table_name: 'user_role', record_id: type::string($after.id), changed_fields: object::keys($after) ?? [], source: 'surreal-event' } };

-- ------------------------------
-- TABLE: work_schedule
-- ------------------------------

DEFINE TABLE work_schedule TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON work_schedule TYPE string PERMISSIONS FULL;
DEFINE FIELD period_end ON work_schedule TYPE datetime PERMISSIONS FULL;
DEFINE FIELD period_start ON work_schedule TYPE datetime PERMISSIONS FULL;
DEFINE FIELD published_at ON work_schedule TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD published_by ON work_schedule TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD status ON work_schedule TYPE string DEFAULT 'draft' PERMISSIONS FULL;

DEFINE INDEX ws_period ON work_schedule FIELDS period_start, period_end;


-- ------------------------------
-- TABLE: workflow
-- ------------------------------

DEFINE TABLE workflow TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON workflow TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD deleted_at ON workflow TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD name ON workflow TYPE string PERMISSIONS FULL;



-- ------------------------------
-- TABLE: workflow_stage
-- ------------------------------

DEFINE TABLE workflow_stage TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD created_at ON workflow_stage TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD is_terminal ON workflow_stage TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD kitchen ON workflow_stage TYPE record<kitchen> PERMISSIONS FULL;
DEFINE FIELD name ON workflow_stage TYPE string PERMISSIONS FULL;
DEFINE FIELD `sequence` ON workflow_stage TYPE int DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD workflow ON workflow_stage TYPE record<workflow> PERMISSIONS FULL;

DEFINE INDEX workflow_stage_seq ON workflow_stage FIELDS workflow, `sequence`;

-- ------------------------------
-- TABLE: automation_rule
-- ------------------------------

DEFINE TABLE automation_rule TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON automation_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD enabled ON automation_rule TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD trigger_type ON automation_rule TYPE string DEFAULT 'schedule' PERMISSIONS FULL;
DEFINE FIELD schedule_time ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD schedule_days ON automation_rule TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD event_name ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD event_large_discount_only ON automation_rule TYPE none | bool | null PERMISSIONS FULL;
DEFINE FIELD live_kind ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD live_threshold ON automation_rule TYPE none | number | null PERMISSIONS FULL;
DEFINE FIELD live_window_minutes ON automation_rule TYPE none | number | null PERMISSIONS FULL;
DEFINE FIELD last_run_key ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD action ON automation_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD channels ON automation_rule TYPE array<string> PERMISSIONS FULL;
DEFINE FIELD recipient_users ON automation_rule TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD recipient_roles ON automation_rule TYPE none | array<string> | null PERMISSIONS FULL;
DEFINE FIELD message ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD prompt ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_by ON automation_rule TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD created_at ON automation_rule TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD updated_at ON automation_rule TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD deleted_at ON automation_rule TYPE none | datetime | null PERMISSIONS FULL;
DEFINE INDEX automation_rule_name ON automation_rule FIELDS name;

-- ------------------------------
-- TABLE: user_notification
-- ------------------------------

DEFINE TABLE user_notification TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD recipient ON user_notification TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD title ON user_notification TYPE string PERMISSIONS FULL;
DEFINE FIELD body ON user_notification TYPE string PERMISSIONS FULL;
DEFINE FIELD severity ON user_notification TYPE string DEFAULT 'info' PERMISSIONS FULL;
DEFINE FIELD source ON user_notification TYPE string DEFAULT 'system' PERMISSIONS FULL;
DEFINE FIELD rule ON user_notification TYPE none | record<automation_rule> | null PERMISSIONS FULL;
DEFINE FIELD security_alert ON user_notification TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD payload ON user_notification TYPE none | object | null FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD read_at ON user_notification TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD archived_at ON user_notification TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD created_at ON user_notification TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX user_notification_recipient_unread ON user_notification FIELDS recipient, read_at, created_at;
DEFINE INDEX user_notification_recipient_archived ON user_notification FIELDS recipient, archived_at, created_at;
DEFINE INDEX user_notification_security_alert ON user_notification FIELDS recipient, security_alert;

-- ------------------------------
-- TABLE: notification_delivery
-- ------------------------------

DEFINE TABLE notification_delivery TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD rule ON notification_delivery TYPE none | record<automation_rule> | null PERMISSIONS FULL;
DEFINE FIELD recipient ON notification_delivery TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE FIELD channel ON notification_delivery TYPE string PERMISSIONS FULL;
DEFINE FIELD status ON notification_delivery TYPE string PERMISSIONS FULL;
DEFINE FIELD error ON notification_delivery TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON notification_delivery TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX notification_delivery_created ON notification_delivery FIELDS created_at;

-- ------------------------------
-- TABLE: automation_event_run
-- ------------------------------

DEFINE TABLE automation_event_run TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD rule ON automation_event_run TYPE record<automation_rule> PERMISSIONS FULL;
DEFINE FIELD event_table ON automation_event_run TYPE string PERMISSIONS FULL;
DEFINE FIELD event_id ON automation_event_run TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON automation_event_run TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX automation_event_run_unique ON automation_event_run FIELDS rule, event_id UNIQUE;

-- ------------------------------
-- TABLE: automation_worker_cursor
-- ------------------------------

DEFINE TABLE automation_worker_cursor TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD table_name ON automation_worker_cursor TYPE string PERMISSIONS FULL;
DEFINE FIELD last_created_at ON automation_worker_cursor TYPE datetime PERMISSIONS FULL;
DEFINE FIELD last_id ON automation_worker_cursor TYPE none | string | null PERMISSIONS FULL;
DEFINE INDEX automation_worker_cursor_table ON automation_worker_cursor FIELDS table_name UNIQUE;

-- ------------------------------
-- TABLE: whatsapp_conversation
-- ------------------------------

DEFINE TABLE whatsapp_conversation TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD phone ON whatsapp_conversation TYPE string PERMISSIONS FULL;
DEFINE FIELD customer ON whatsapp_conversation TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD customer_name ON whatsapp_conversation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD last_message_at ON whatsapp_conversation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD last_preview ON whatsapp_conversation TYPE string DEFAULT '' PERMISSIONS FULL;
DEFINE FIELD created_at ON whatsapp_conversation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD unread_count ON whatsapp_conversation TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD last_read_at ON whatsapp_conversation TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD blocked ON whatsapp_conversation TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD agent_taken ON whatsapp_conversation TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD taken_by ON whatsapp_conversation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD taken_at ON whatsapp_conversation TYPE none | datetime | null PERMISSIONS FULL;
DEFINE FIELD cart ON whatsapp_conversation TYPE any PERMISSIONS FULL;
DEFINE FIELD pending ON whatsapp_conversation TYPE option<object|null> FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD last_order ON whatsapp_conversation TYPE option<record<order>|null> PERMISSIONS FULL;
DEFINE INDEX whatsapp_conversation_phone ON whatsapp_conversation FIELDS phone UNIQUE;
DEFINE INDEX whatsapp_conversation_last_message ON whatsapp_conversation FIELDS last_message_at;

-- ------------------------------
-- TABLE: whatsapp_message
-- ------------------------------

DEFINE TABLE whatsapp_message TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD conversation ON whatsapp_message TYPE record<whatsapp_conversation> PERMISSIONS FULL;
DEFINE FIELD direction ON whatsapp_message TYPE string ASSERT $value INSIDE ['in', 'out'] PERMISSIONS FULL;
DEFINE FIELD body ON whatsapp_message TYPE string PERMISSIONS FULL;
DEFINE FIELD provider_message_id ON whatsapp_message TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON whatsapp_message TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX whatsapp_message_conversation ON whatsapp_message FIELDS conversation, created_at;
DEFINE INDEX whatsapp_message_provider_id ON whatsapp_message FIELDS provider_message_id UNIQUE;

-- ------------------------------
-- TABLE: order_progress_target
-- ------------------------------

DEFINE TABLE order_progress_target TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD order ON order_progress_target TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD channel ON order_progress_target TYPE string PERMISSIONS FULL;
DEFINE FIELD conversation_key ON order_progress_target TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD recipient ON order_progress_target TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON order_progress_target TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX order_progress_target_order_channel ON order_progress_target FIELDS order, channel UNIQUE;
DEFINE INDEX order_progress_target_created ON order_progress_target FIELDS created_at;

-- ------------------------------
-- TABLE: order_progress_notice
-- ------------------------------

DEFINE TABLE order_progress_notice TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD order ON order_progress_notice TYPE record<order> PERMISSIONS FULL;
DEFINE FIELD milestone ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD channel ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD recipient ON order_progress_notice TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD body ON order_progress_notice TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON order_progress_notice TYPE string PERMISSIONS FULL;
DEFINE FIELD error ON order_progress_notice TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON order_progress_notice TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD updated_at ON order_progress_notice TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX order_progress_notice_unique ON order_progress_notice FIELDS order, milestone, channel UNIQUE;
DEFINE INDEX order_progress_notice_order ON order_progress_notice FIELDS order;

-- ------------------------------
-- TABLE: loyalty_program
-- ------------------------------

DEFINE TABLE loyalty_program TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON loyalty_program TYPE string PERMISSIONS FULL;
DEFINE FIELD earn_points_per_currency ON loyalty_program TYPE float DEFAULT 1 PERMISSIONS FULL;
DEFINE FIELD min_redeem_points ON loyalty_program TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD card_prefix ON loyalty_program TYPE string DEFAULT 'LC' PERMISSIONS FULL;
DEFINE FIELD google_review_url ON loyalty_program TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD is_active ON loyalty_program TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD updated_at ON loyalty_program TYPE datetime DEFAULT time::now() PERMISSIONS FULL;

-- ------------------------------
-- TABLE: customer_group
-- ------------------------------

DEFINE TABLE customer_group TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON customer_group TYPE string PERMISSIONS FULL;
DEFINE FIELD slug ON customer_group TYPE string PERMISSIONS FULL;
DEFINE FIELD created_at ON customer_group TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX customer_group_slug ON customer_group FIELDS slug UNIQUE;

-- ------------------------------
-- TABLE: loyalty_transaction
-- ------------------------------

DEFINE TABLE loyalty_transaction TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;

DEFINE FIELD customer ON loyalty_transaction TYPE record<customer> PERMISSIONS FULL;
DEFINE FIELD type ON loyalty_transaction TYPE string PERMISSIONS FULL;
DEFINE FIELD points ON loyalty_transaction TYPE int PERMISSIONS FULL;
DEFINE FIELD balance_after ON loyalty_transaction TYPE int PERMISSIONS FULL;
DEFINE FIELD order ON loyalty_transaction TYPE none | record<order> | null PERMISSIONS FULL;
DEFINE FIELD payment ON loyalty_transaction TYPE none | record<order_payment> | null PERMISSIONS FULL;
DEFINE FIELD amount ON loyalty_transaction TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD description ON loyalty_transaction TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON loyalty_transaction TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD created_by ON loyalty_transaction TYPE none | record<user> | null PERMISSIONS FULL;
DEFINE INDEX loyalty_txn_customer ON loyalty_transaction FIELDS customer;
DEFINE INDEX loyalty_txn_order ON loyalty_transaction FIELDS order;
DEFINE INDEX loyalty_txn_created ON loyalty_transaction FIELDS created_at;

-- ------------------------------
-- TABLE: feedback_form
-- ------------------------------

DEFINE TABLE feedback_form TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON feedback_form TYPE string PERMISSIONS FULL;
DEFINE FIELD token ON feedback_form TYPE string PERMISSIONS FULL;
DEFINE FIELD enabled ON feedback_form TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD fields ON feedback_form TYPE array DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD fields.* ON feedback_form TYPE object FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD thank_you ON feedback_form TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD google_review_url ON feedback_form TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD ask_table ON feedback_form TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD print_on_receipt ON feedback_form TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD created_at ON feedback_form TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD updated_at ON feedback_form TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX feedback_form_token ON feedback_form FIELDS token UNIQUE;

-- ------------------------------
-- TABLE: feedback_response
-- ------------------------------

DEFINE TABLE feedback_response TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD form ON feedback_response TYPE record<feedback_form> PERMISSIONS FULL;
DEFINE FIELD answers ON feedback_response TYPE object FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD rating ON feedback_response TYPE none | float | null PERMISSIONS FULL;
DEFINE FIELD table_number ON feedback_response TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON feedback_response TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX feedback_response_form ON feedback_response FIELDS form;
DEFINE INDEX feedback_response_created ON feedback_response FIELDS created_at;

-- ------------------------------
-- TABLE: loyalty_campaign
-- ------------------------------

DEFINE TABLE loyalty_campaign TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD name ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD group ON loyalty_campaign TYPE none | record<customer_group> | null PERMISSIONS FULL;
DEFINE FIELD channel ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD channels ON loyalty_campaign TYPE none | array<string> | null DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD body ON loyalty_campaign TYPE string PERMISSIONS FULL;
DEFINE FIELD subject ON loyalty_campaign TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD whatsapp_template ON loyalty_campaign TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON loyalty_campaign TYPE string DEFAULT 'draft' PERMISSIONS FULL;
DEFINE FIELD sent_count ON loyalty_campaign TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD failed_count ON loyalty_campaign TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD created_at ON loyalty_campaign TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD sent_at ON loyalty_campaign TYPE none | datetime | null PERMISSIONS FULL;

-- ------------------------------
-- TABLE: loyalty_campaign_recipient
-- ------------------------------

DEFINE TABLE loyalty_campaign_recipient TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;

DEFINE FIELD campaign ON loyalty_campaign_recipient TYPE record<loyalty_campaign> PERMISSIONS FULL;
DEFINE FIELD customer ON loyalty_campaign_recipient TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD destination ON loyalty_campaign_recipient TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD channel ON loyalty_campaign_recipient TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD status ON loyalty_campaign_recipient TYPE string PERMISSIONS FULL;
DEFINE FIELD error ON loyalty_campaign_recipient TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD sent_at ON loyalty_campaign_recipient TYPE none | datetime | null PERMISSIONS FULL;
DEFINE INDEX loyalty_campaign_recipient_campaign ON loyalty_campaign_recipient FIELDS campaign;

UPSERT loyalty_program:default SET
  name = 'Loyalty',
  earn_points_per_currency = 1,
  min_redeem_points = 0,
  card_prefix = 'LC',
  is_active = true,
  updated_at = time::now();

-- Table reservations for dine-in bookings.
DEFINE TABLE reservation TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD customer ON reservation TYPE none | record<customer> | null PERMISSIONS FULL;
DEFINE FIELD name ON reservation TYPE string PERMISSIONS FULL;
DEFINE FIELD phone ON reservation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD party_size ON reservation TYPE int PERMISSIONS FULL;
DEFINE FIELD starts_at ON reservation TYPE datetime PERMISSIONS FULL;
DEFINE FIELD duration_minutes ON reservation TYPE int DEFAULT 90 PERMISSIONS FULL;
DEFINE FIELD table ON reservation TYPE none | record<floor_table> | null PERMISSIONS FULL;
DEFINE FIELD status ON reservation TYPE string DEFAULT 'pending' PERMISSIONS FULL;
DEFINE FIELD source ON reservation TYPE string DEFAULT 'staff' PERMISSIONS FULL;
DEFINE FIELD notes ON reservation TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD created_at ON reservation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD updated_at ON reservation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX reservation_starts_at ON reservation FIELDS starts_at;
DEFINE INDEX reservation_status ON reservation FIELDS status;
