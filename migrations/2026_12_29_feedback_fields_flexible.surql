-- SCHEMAFULL arrays/objects reject nested keys unless the item/object is FLEXIBLE.
DEFINE FIELD OVERWRITE fields ON feedback_form TYPE array DEFAULT [] PERMISSIONS FULL;
DEFINE FIELD OVERWRITE fields.* ON feedback_form TYPE object FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD OVERWRITE answers ON feedback_response TYPE object FLEXIBLE PERMISSIONS FULL;
