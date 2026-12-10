# Items and stock master data

Maintain inventory items, categories, and storage locations that drive stock valuation and documents.

### Items

1. Open the Items tab.
2. Create or edit items with code, unit of measure, reorder levels, and suppliers.
3. Items appear on purchases, issues, recipes, and the current inventory summary.

> _Screenshot pending: `inventory-items-list.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Item categories

Categories group items for filtering and reporting.

1. Open the Item Categories tab.
2. Add categories that match how the kitchen and warehouse organize stock.
3. Assign categories on each item form.

> _Screenshot pending: `inventory-items-categories.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Locations

1. Open the Locations tab.
2. Define stores, fridges, or kitchens where stock is held.
3. Documents (purchases, transfers, issues) always reference a location.

> _Screenshot pending: `inventory-items-locations.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Link to units and suppliers

Item forms depend on Units and Suppliers master data. Create those first (Inventory → Units / Suppliers).

1. Ensure units and suppliers exist (see Units and suppliers chapter).
2. On the item form, pick stock unit and default supplier when purchasing.
3. Save — purchases and recipes resolve against these references.

**Fields**

- **Unit** — Stock unit of measure from Units master.
- **Supplier** — Optional default vendor from Suppliers master.

![Item form referencing units/suppliers.](images/en/inventory-items-master-link.png)

*Item form referencing units/suppliers.*
