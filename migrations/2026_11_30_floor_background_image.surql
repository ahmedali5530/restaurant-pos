-- Floor plan tiled background image (bytes + mime), alongside background color.

DEFINE FIELD OVERWRITE background_image ON floor TYPE none | bytes | null PERMISSIONS FULL;
DEFINE FIELD OVERWRITE background_image_mime ON floor TYPE none | string | null PERMISSIONS FULL;
