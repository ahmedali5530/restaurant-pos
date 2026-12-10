# Settings

Device and venue operational preferences live on Settings. Open Settings with the wrench button at the bottom of the left sidebar after you sign in. Some cards apply only to this browser; others are global and may require manager PIN approval when saving.

### Open Settings

1. Sign in with a user who can access Settings.
2. On the left sidebar, tap the wrench button.
3. The Settings page shows configuration cards in a multi-column layout.

> _Screenshot pending: `settings-nav.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Settings overview

Each card controls one area. Cards may be empty or restricted based on your role permissions.

1. Scroll through the page to find the card you need.
2. Change values on a card, then save when the card provides a Save action.
3. Some cards apply only to this browser or device; others apply globally or to your user profile.

> _Screenshot pending: `settings-overview.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### What's new

1. Open the What's new card to see the latest release date in the app.
2. Tap Open to show the full product update notes again (useful after dismissing them at login).

> _Screenshot pending: `settings-whats-new.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Cache

1. Open the Cache card if menus or related data look stale.
2. Tap Reload cache to refresh cached catalog data from the database.

> _Screenshot pending: `settings-cache.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Language and text direction

1. Open the Language card.
2. Select the display language for this device.
3. Choose LTR or RTL text direction when needed (for example Arabic).
4. The change applies immediately for this terminal.

> _Screenshot pending: `settings-language.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Translate receipts

When enabled, printed receipt text follows the terminal language settings where supported.

1. Open the Translate receipts card.
2. Toggle Enabled on or off.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-translate-receipts.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Default printers

1. Open the Default printers card.
2. Optionally enable system printers for this browser/terminal.
3. Assign printers for temp, final, refund, delivery, and summary prints.
4. Save printer settings when finished.

> _Screenshot pending: `settings-printers.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Print options

1. Open the Print options card.
2. Set how many physical copies each print type should produce.
3. Set max temp/final print attempts per order (0 means unlimited).
4. Save print options when finished.

> _Screenshot pending: `settings-print-options.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Active menus

Choose which menus this venue/device can sell from. Only selected menus appear while taking orders.

1. Open the Menus card.
2. Select one or more active menus from the multi-select list.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-menus.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Service charges

Default service charge applied in payment when service is used (percent or fixed).

1. Open the Service charges card.
2. Choose type (Percent or Fixed) and enter the value.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-service-charges.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Closing cycle

Defines the business day window used for closing and day-range operations (for example overnight venues that run past midnight).

1. Open the Closing cycle card.
2. Enable or disable the custom cycle.
3. Set start time and end time of the business day.
4. Save (manager approval may be required).

> _Screenshot pending: `settings-closing-cycle.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Invoice numbers

One policy engine controls how POS invoice numbers are minted, reset, scoped, and formatted. The integer stays fiscal-safe; the display string is snapshotted at mint. Sync all tills after changing this global setting.

1. Open the Invoice numbers card.
2. Pick a preset (Date reset is recommended for fiscal countries).
3. Adjust template tokens ({seq}, {prefix}, {yyyy}, {branch}, {terminal}, …), pad, start-at, branch code, and this terminal’s code as needed.
4. Read the pros/cons text for the selected preset. Terminal, pool, and hybrid presets require acknowledging fiscal-gap risk before save.
5. Save (manager approval may be required), then Sync / Reload cache on other tills.

> _Screenshot pending: `settings-invoice-numbers.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Auto check close

Automatically settle open checks at the end of a cycle using a default payment type.

1. Open the Auto check close card.
2. Enable the feature and choose whether to print on close.
3. Select the payment type used when auto-closing.
4. Save (manager approval may be required).

> _Screenshot pending: `settings-auto-check-close.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Session security

1. Open the Session security card.
2. Enable idle protection if the terminal should lock or log out after inactivity.
3. Set idle minutes and whether the action is lock or logout.
4. Save the settings (manager approval may be required).

> _Screenshot pending: `settings-session-security.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Auto clock-out

Automatically clocks out staff when the shift ends and/or at a defined clock time.

1. Open the Auto clock-out card.
2. Enable automatic clock-out.
3. Choose triggers: on shift end, at a defined time, or both.
4. If using a defined time, set the time of day.
5. Save (manager approval may be required).

> _Screenshot pending: `settings-auto-clock-out.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Show inclusive prices

When enabled, menu and order UI can display tax-inclusive prices according to venue tax configuration.

1. Open the Show inclusive prices card.
2. Toggle Enabled on or off.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-show-inclusive-prices.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Currency symbol

Control whether the currency symbol is shown on screen and on printed receipts.

1. Open the Currency symbol card.
2. Toggle show in UI and/or show on receipts.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-currency-symbol.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### On-screen keyboard

1. Open the On screen keyboard card.
2. Toggle enabled/disabled for the virtual keyboard on this device.

> _Screenshot pending: `settings-touch.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Inventory settings

Global inventory behavior: ledger, batch/expiry, costing method, purchase discounts/taxes, and allocation defaults. Mostly used when inventory modules are active.

1. Open the Inventory settings card.
2. Toggle ledger, batch tracking, expiry, manufacturing dates, and purchase options as needed.
3. Choose costing method and default allocation / tax behavior.
4. Save (manager approval may be required).

> _Screenshot pending: `settings-inventory.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Items visibility

Per-terminal display options for menu search, cart totals, and order cards. Changes apply immediately on this device.

1. Open the Items visibility card.
2. Under Menu: enable dish search, search type (number vs both), and show dish numbers.
3. Under Cart: show or hide totals in the cart.
4. Under Orders: show or hide totals and other order-card fields as listed.

> _Screenshot pending: `settings-items-visibility.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Backup and restore

1. Open Settings → Backup / restore.
2. Create a backup download or restore from a file when your role allows.
3. Treat restore as destructive — confirm before overwriting.

**Fields**

- **Backup** — Exports a restore package for this venue/database scope.
- **Restore** — Imports a package; requires confirmation and appropriate permissions.

![Backup and restore card.](images/en/settings-backup-restore.png)

*Backup and restore card.*

### Branding and theme

1. Open Branding to set logo and guest-facing brand assets.
2. Open Theme to pick light/dark or accent preferences for this terminal.
3. Save each card when finished.

**Fields**

- **Logo** — Uploaded mark used on receipts and customer display when enabled.
- **Theme** — Terminal UI theme preference.

![Branding and theme cards.](images/en/settings-branding-theme.png)

*Branding and theme cards.*

### Catalog sync

1. Open Catalog sync when HQ/branch sync is enabled.
2. Pull or push catalog updates per your topology.
3. Reload cache after sync so Menu reflects changes.

![Catalog sync card.](images/en/settings-catalog-sync.png)

*Catalog sync card.*

### POS mode

1. Open POS mode.
2. Choose restaurant (floor) vs retail/quick preferences when offered.
3. Save so this terminal opens the intended selling screen.

**Fields**

- **Mode** — Controls default selling UX (floor menu vs quick order emphasis).

![POS mode card.](images/en/settings-pos-mode.png)

*POS mode card.*

### Scale barcode

1. Open Scale barcode.
2. Configure PLU length, weight/price embedded barcode rules for Quick Order scans.
3. Save and test with a sample scale label.

**Fields**

- **PLU length / format** — How embedded scale barcodes map to dishes and quantities.

![Scale barcode parsing card.](images/en/settings-scale-barcode.png)

*Scale barcode parsing card.*

### Customer display

1. Open Customer display (see Customer display chapter for full pairing steps).
2. Enable and copy the pairing URL for the second screen.

![Customer display Settings card.](images/en/settings-customer-display.png)

*Customer display Settings card.*

### License

1. Open License (see License chapter).
2. Activate with CRM key and secret when enforcement is enabled.

![License Settings card.](images/en/settings-license.png)

*License Settings card.*
