-- KRA per-dish fiscal overrides moved to integration_entity_mapping.external_payload.
-- Data copy runs in backfill-kra-dish-fields-to-mapping.cjs before this migration.
-- REMOVE FIELD drops the definition but leaves leftover record keys; UNSET strips them.

REMOVE FIELD IF EXISTS kra_item_cls_cd ON TABLE menu_item;
REMOVE FIELD IF EXISTS kra_tax_ty_cd ON TABLE menu_item;

UPDATE menu_item
UNSET kra_item_cls_cd, kra_tax_ty_cd
WHERE object::keys($this) CONTAINS 'kra_item_cls_cd'
   OR object::keys($this) CONTAINS 'kra_tax_ty_cd';
