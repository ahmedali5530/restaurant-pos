-- Dish description and allergens for POS, WhatsApp, QR, and the delivery menu.

DEFINE FIELD IF NOT EXISTS description ON menu_item TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS allergens ON menu_item TYPE none | array<string> | null PERMISSIONS FULL;

DEFINE FUNCTION OVERWRITE fn::delivery_menu() {
	LET $setting = (SELECT * FROM setting WHERE key = 'delivery_menu' LIMIT 1 FETCH
		values,
		values.items.menu_menu_item,
		values.items.menu_item,
		values.items.menu_item.categories,
		values.items.menu_item.tax
	);
	RETURN $setting;
} PERMISSIONS FULL;
