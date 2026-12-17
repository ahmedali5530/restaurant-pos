-- Per-table cover background image (bytes + mime), alongside background color.

DEFINE FIELD OVERWRITE background_image ON floor_table TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD OVERWRITE background_image_mime ON floor_table TYPE none | string | null PERMISSIONS FULL;
