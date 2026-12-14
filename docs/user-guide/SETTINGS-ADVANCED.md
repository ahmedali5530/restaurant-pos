# Advanced device settings

Administrators use Settings for venue-wide operational controls: closing cycle, auto check close, session security, auto clock-out, service charges, active menus, inventory preferences, and printers. Open Settings with the wrench on the sidebar.

### Settings for administrators

1. Sign in with a user that can change venue settings.
2. Open Settings from the wrench control.
3. Focus on cards that affect the whole venue, not only this browser's language or touch preference.

> _Screenshot pending: `settings-adv-overview.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Closing cycle

Defines the business-day window used for closing and day-range operations.

1. Enable a custom cycle when the venue runs overnight.
2. Set start and end times for the business day.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-adv-closing-cycle.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Auto check close

1. Enable automatic settlement of open checks at cycle end.
2. Choose whether to print and which payment type to use.
3. Save when finished.

> _Screenshot pending: `settings-adv-auto-check-close.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Session security

1. Enable idle lock or logout for unattended terminals.
2. Set idle minutes and the action (lock vs logout).
3. Save (manager approval may be required).

> _Screenshot pending: `settings-adv-session-security.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Auto clock-out

1. Enable automatic clock-out for labor accuracy.
2. Choose triggers: shift end, defined time, or both.
3. Save when finished.

> _Screenshot pending: `settings-adv-auto-clock-out.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Service charges

1. Set default service charge type (percent or fixed) and value.
2. These defaults apply when service charge is used on payment.
3. Save (manager approval may be required).

> _Screenshot pending: `settings-adv-service-charges.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Active menus

1. Select which menus this terminal can sell from.
2. Save so floor staff see the correct categories and dishes.
3. Combine with Manage → Menus for full menu maintenance.

> _Screenshot pending: `settings-adv-menus.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Inventory settings

1. Configure inventory-related device preferences used by stock flows.
2. Save when finished.
3. Deep inventory documents live under the Inventory sidebar.

> _Screenshot pending: `settings-adv-inventory.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Printers

1. Assign receipt, kitchen, and other printers for this device.
2. Save so tickets and receipts print to the correct hardware.
3. Print options on neighboring cards control what is printed.

> _Screenshot pending: `settings-adv-printers.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Backup and restore (admin)

1. Administrators use Backup / restore for venue-wide disaster recovery.
2. Schedule offline copies; restore only with change control.

![Backup card for administrators.](images/en/settings-adv-backup.png)

*Backup card for administrators.*

### Branding / theme (admin)

1. Set venue branding used on prints and guest display.
2. Align theme with brand guidelines for front-of-house terminals.

![Branding for administrators.](images/en/settings-adv-branding.png)

*Branding for administrators.*

### Number policy

Controls invoice / order number sequences and formatting.

1. Open Number policy.
2. Set prefixes, padding, and reset rules for document numbers.
3. Save before go-live so fiscal and accounting sequences stay stable.

**Fields**

- **Prefix / padding** — How new invoice numbers are generated.
- **Reset rule** — When sequences reset (never, daily, yearly).

![Number policy card.](images/en/settings-adv-number-policy.png)

*Number policy card.*

### POS mode and scale barcode

1. Confirm POS mode and scale barcode for retail terminals.
2. Document which devices use Quick Order vs floor Menu.

![POS mode / scale settings for admins.](images/en/settings-adv-pos-mode.png)

*POS mode / scale settings for admins.*
