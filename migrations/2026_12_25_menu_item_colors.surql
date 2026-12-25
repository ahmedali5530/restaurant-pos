-- Optional tile colors for dishes on Menu, Quick Order, and the menu designer.

DEFINE FIELD IF NOT EXISTS color ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS background ON menu_item TYPE none | string | null PERMISSIONS FULL;
