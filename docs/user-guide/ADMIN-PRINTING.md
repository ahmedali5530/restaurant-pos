# Printers and print settings

Define printer records in Manage, configure what each print job contains, then assign printers to devices in Settings.

### Printers

Printer records store connection details used across receipt, kitchen, and report printing.

1. Open the Printers tab.
2. Add printers with name, type, and connection settings.
3. Use Test print on a printer row to send a short slip. The row stays on Printed when the server finished sending it, or shows the print server error.
4. Link printers to kitchens and device Settings so tickets reach the right hardware.

> _Screenshot pending: `admin-printers.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Print settings

Print settings control templates and options for temp bills, final receipts, kitchen tickets, summaries, and delivery slips.

1. Open the Print settings tab.
2. Edit each print type (Temp, Final, Kitchen, Summary, Delivery).
3. Save so new orders use the updated layout and fields.

> _Screenshot pending: `admin-print-settings.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Printer form

1. Open Admin → Printing → Printers.
2. Add name and connection: network IP/port or USB identifiers.
3. Choose printer type (receipt, kitchen, label).
4. Save — assign in kitchens and device settings.

**Fields**

- **Name** — Friendly name in admin and device pickers.
- **Type** — Receipt, kitchen, or label driver profile.
- **IP address / port** — Network ESC/POS connection.
- **VID / PID** — USB vendor/product IDs for direct-attached printers.

> _Screenshot pending: `admin-printing-printer-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Print setting form

Each print job type (temp bill, final receipt, kitchen, summary, delivery) has its own template.

1. Open Print settings tab and pick a job type.
2. Configure logo, header/footer sections, VAT block, and margins.
3. Toggle line columns shown on receipts.
4. Save — the next print uses the updated layout.

**Fields**

- **Show logo** — Includes uploaded logo on the ticket.
- **Logo width / height / preset** — Print size in dots (default 150×150). Presets fill width and height; images stretch to the box.
- **Header / footer sections** — Text (wraps across lines) or image blocks with optional width/height above and below the body.
- **VAT name / number** — Tax registration block on guest receipts.
- **Margins** — Top, bottom, left, right spacing in printer dots.
- **Item columns** — Toggle number, name, qty, price, and line total columns.

> _Screenshot pending: `admin-printing-print-setting-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_
