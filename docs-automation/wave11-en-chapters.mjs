/**
 * Wave 11 — English master chapters (feature gaps + expands).
 * Merged by generate-wave11-locales.mjs into docs/user-guide/locales/{lang}/*.json
 *
 * @typedef {{ name: string, effect: string }} Field
 * @typedef {{ id: string, title: string, intro?: string, steps: string[], image: string, caption: string, fields?: Field[], note?: string }} Section
 * @typedef {{ title?: string, intro?: string, sections: Section[] }} Chapter
 */

/** @type {Record<string, Chapter>} */
export const WAVE11_EN = {
  'quick-order': {
    title: 'Quick Order',
    intro:
      'Quick Order (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues.',
    sections: [
      {
        id: 'open',
        title: 'Open Quick Order',
        intro: 'Open from the sidebar when the quick module is enabled for your build and role.',
        steps: [
          'Sign in with a user that can access Quick Order.',
          'Tap Quick Order in the sidebar (or go to /quick).',
          'The screen shows scan status, browse catalog, cart, and checkout.',
        ],
        image: 'quick-order-overview.png',
        caption: 'Quick Order screen with scan, browse, and cart.',
        fields: [],
      },
      {
        id: 'scan',
        title: 'Barcode scan',
        intro: 'USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.',
        steps: [
          'Keep focus in the scan input (it refocuses after each scan).',
          'Scan a product barcode or enter a PLU and press Enter.',
          'Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).',
          'Review scan status for the last code and any unknown-PLU warnings.',
        ],
        image: 'quick-order-scan.png',
        caption: 'Scan status and barcode input.',
        fields: [
          { name: 'Scan input', effect: 'Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart.' },
          { name: 'Last scan', effect: 'Shows the most recent code for troubleshooting mis-scans.' },
        ],
      },
      {
        id: 'browse',
        title: 'Browse catalog',
        intro: 'When scanning is not enough, browse categories and dishes like a simplified menu.',
        steps: [
          'Expand Browse if it is collapsed.',
          'Pick a category, then tap a dish to add it.',
          'Modifiers open when the dish requires them; complete the modal to add the line.',
        ],
        image: 'quick-order-browse.png',
        caption: 'Browse panel for tap-to-add dishes.',
        fields: [],
      },
      {
        id: 'cart-pay',
        title: 'Cart and quick checkout',
        intro: 'The cart lists lines with qty edits. Quick checkout settles with a payment type without the full payment editor.',
        steps: [
          'Adjust quantities on cart lines as needed.',
          'Choose a payment type and amount in the quick checkout panel.',
          'Tap Complete to settle, or open full Payment when you need tax/discount/tip editors.',
        ],
        image: 'quick-order-cart.png',
        caption: 'Quick Order cart and checkout panel.',
        fields: [
          { name: 'Payment type', effect: 'Tender method for this sale (Cash, Card, Points, Remote when configured).' },
          { name: 'Amount', effect: 'Tendered amount; change shows when overpaid on cash-like types.' },
          { name: 'Complete', effect: 'Posts the sale and clears the cart for the next guest.' },
          { name: 'Full payment', effect: 'Opens the standard payment screen for advanced adjustments.' },
        ],
      },
    ],
  },

  'customer-display': {
    title: 'Customer display',
    intro:
      'The customer display shows the live cart and totals on a second screen or browser. Configure ads and pairing in Settings, then open /customer-display with the pairing URL.',
    sections: [
      {
        id: 'settings',
        title: 'Settings card',
        intro: 'Enable the display, set idle ads, and copy the pairing link for another browser.',
        steps: [
          'Open Settings and find the Customer display card.',
          'Enable the display and optionally configure idle media / ads.',
          'Copy the pairing URL (terminal + pair token) for the guest-facing browser.',
          'Launch the display from the toolbar or Menu/Quick Order when available.',
        ],
        image: 'customer-display-settings.png',
        caption: 'Customer display Settings card.',
        fields: [
          { name: 'Enabled', effect: 'Turns customer-display broadcasting on for this terminal.' },
          { name: 'Idle ads / media', effect: 'Playlist shown when the cart is empty.' },
          { name: 'Pairing URL', effect: 'Opens /customer-display with terminal and pair query params for a second browser without Surreal login.' },
        ],
      },
      {
        id: 'screen',
        title: 'Display screen',
        intro: 'The guest screen lists lines, modifiers, adjustments, and the grand total.',
        steps: [
          'Open the pairing URL on the second monitor or tablet.',
          'Add items on the POS — lines and totals update live.',
          'After pay, the display clears (thank-you briefly when configured).',
        ],
        image: 'customer-display-screen.png',
        caption: 'Customer-facing cart and total.',
        fields: [],
      },
    ],
  },

  'ai-assistant': {
    title: 'AI assistant',
    intro:
      'The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm.',
    sections: [
      {
        id: 'open',
        title: 'Open the assistant',
        steps: [
          'Sign in on a screen where the assistant widget is allowed.',
          'Tap the assistant icon in the app toolbar.',
          'The panel opens with chat history, examples, and settings.',
        ],
        image: 'ai-assistant-panel.png',
        caption: 'AI assistant panel open from the toolbar.',
        fields: [],
      },
      {
        id: 'ask',
        title: 'Ask and review answers',
        intro: 'Type a question or pick an example prompt. The assistant may call tools; review results before acting.',
        steps: [
          'Enter a prompt (e.g. today’s sales, stock on hand, customer statement).',
          'Wait for the answer; expand the panel for long responses.',
          'If a write proposal appears, review the preview and confirm or reject.',
          'Use Settings in the panel to adjust persona or preferences when available.',
        ],
        image: 'ai-assistant-chat.png',
        caption: 'Assistant conversation with tool-backed answer.',
        fields: [
          { name: 'Prompt', effect: 'Natural-language request; drives tool selection within your role permissions.' },
          { name: 'Write proposal', effect: 'Suggested create/update/delete; only applied after you confirm.' },
          { name: 'Examples', effect: 'Starter prompts grouped by category (orders, inventory, accounts, HR).' },
        ],
      },
    ],
  },

  license: {
    title: 'License',
    intro:
      'POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired.',
    sections: [
      {
        id: 'settings',
        title: 'License Settings card',
        steps: [
          'Open Settings → License.',
          'Review status (active, grace, locked) and expiry when shown.',
          'Enter license key and secret from your CRM, then Activate.',
          'If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment.',
        ],
        image: 'license-settings.png',
        caption: 'License card on Settings.',
        fields: [
          { name: 'License key', effect: 'Venue key issued by CRM.' },
          { name: 'Secret', effect: 'Paired secret for activation.' },
          { name: 'Activate', effect: 'Calls the license API and stores status locally for enforcement.' },
        ],
      },
      {
        id: 'screen',
        title: 'License screen and lock',
        intro: 'When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.',
        steps: [
          'Open /license or follow the lock overlay prompt.',
          'Enter key and secret, then activate.',
          'After success, continue to the normal POS routes.',
        ],
        image: 'license-screen.png',
        caption: 'License activation screen / lock overlay.',
        fields: [],
      },
    ],
  },

  'admin-qr-ordering': {
    title: 'QR / self ordering',
    intro:
      'Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close.',
    sections: [
      {
        id: 'config',
        title: 'QR Ordering tab',
        steps: [
          'Open Manage → QR Ordering.',
          'Enable self-order and set menu, payment, and table binding options.',
          'Copy or print table QR URLs for guests.',
          'Test by opening a table URL and placing a guest order.',
        ],
        image: 'admin-qr-ordering.png',
        caption: 'QR Ordering configuration in Manage.',
        fields: [
          { name: 'Enabled', effect: 'Turns guest QR ordering on for configured tables.' },
          { name: 'Menu / order type', effect: 'Which catalog and order type guest orders use.' },
          { name: 'Table QR URL', effect: 'Per-table link guests scan to start an order.' },
        ],
      },
    ],
  },

  'admin-availability': {
    title: 'Item availability',
    intro:
      'Manage → Availability controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts.',
    sections: [
      {
        id: 'panel',
        title: 'Availability panel',
        steps: [
          'Open Manage → Availability.',
          'Find a dish and set Available / Unavailable or a remaining sale limit.',
          'Save so Menu and Quick Order hide or cap the item immediately after cache refresh.',
          'For modifier-level limits, edit the dish form → modifier availability on that parent dish.',
        ],
        image: 'admin-availability.png',
        caption: 'Availability maintenance panel.',
        fields: [
          { name: 'Available', effect: 'Dish can be sold; when off, POS shows unavailable.' },
          { name: 'Sale limit', effect: 'Maximum remaining units that can be sold today (or until reset).' },
        ],
      },
    ],
  },

  'admin-security': {
    title: 'Security alerts',
    intro:
      'Manage → Security alerts lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents.',
    sections: [
      {
        id: 'panel',
        title: 'Security alerts panel',
        steps: [
          'Open Manage → Security alerts.',
          'Filter by date range, user, or alert type.',
          'Open a row to see context (order, amount, reason).',
          'Use findings with Reports and Orders history for follow-up.',
        ],
        image: 'admin-security-alerts.png',
        caption: 'Security alerts list.',
        fields: [],
      },
    ],
  },

  'admin-catalog-publish': {
    title: 'Catalog publish',
    intro:
      'Manage → Catalog publish (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish.',
    sections: [
      {
        id: 'panel',
        title: 'Publish panel',
        steps: [
          'Open Manage → Catalog publish when the tab is visible.',
          'Review pending catalog changes.',
          'Publish to selected branches or environments.',
          'If the tab is missing, catalog publish is disabled for this build — skip this chapter.',
        ],
        image: 'admin-catalog-publish.png',
        caption: 'Catalog publish panel (when enabled).',
        fields: [
          { name: 'Target branches', effect: 'Which venues receive the published catalog snapshot.' },
          { name: 'Publish', effect: 'Pushes HQ menu/master data to selected branches.' },
        ],
      },
    ],
  },

  'inventory-master': {
    title: 'Units and suppliers',
    intro:
      'Inventory master data: units of measure and suppliers used on items, purchases, and production. Create these before building item records.',
    sections: [
      {
        id: 'units',
        title: 'Units',
        steps: [
          'Open Inventory → Units.',
          'Add units (e.g. kg, L, each) with symbols as needed.',
          'Use units on items, recipes, and purchase lines.',
        ],
        image: 'inventory-units.png',
        caption: 'Units master list.',
        fields: [
          { name: 'Name', effect: 'Unit label shown on forms and reports.' },
          { name: 'Symbol', effect: 'Short display symbol (kg, ml, ea).' },
        ],
      },
      {
        id: 'unit-form',
        title: 'Unit form',
        steps: [
          'Tap Add on the Units tab.',
          'Enter name and symbol, then save.',
        ],
        image: 'inventory-unit-form.png',
        caption: 'Add/edit unit modal.',
        fields: [
          { name: 'Name', effect: 'Required unique unit name.' },
          { name: 'Symbol', effect: 'Optional short code for dense grids.' },
        ],
      },
      {
        id: 'suppliers',
        title: 'Suppliers',
        steps: [
          'Open Inventory → Suppliers.',
          'Add vendor name and contact details.',
          'Link suppliers on purchase orders and items.',
        ],
        image: 'inventory-suppliers.png',
        caption: 'Suppliers master list.',
        fields: [
          { name: 'Name', effect: 'Vendor display name on POs and statements.' },
          { name: 'Contact / phone / email', effect: 'Optional contact fields for purchasing.' },
        ],
      },
      {
        id: 'supplier-form',
        title: 'Supplier form',
        steps: [
          'Tap Add on the Suppliers tab.',
          'Fill name and optional contacts, then save.',
        ],
        image: 'inventory-supplier-form.png',
        caption: 'Add/edit supplier modal.',
        fields: [
          { name: 'Name', effect: 'Required supplier name.' },
          { name: 'Address / tax id', effect: 'Optional purchasing and AP reference fields.' },
        ],
      },
    ],
  },

  // --- Expands ---
  cart: {
    sections: [
      {
        id: 'hold-fire',
        title: 'Hold and fire',
        intro: 'Hold keeps selected new lines from kitchen until you fire them. Fire sends held lines to kitchen workflows/print.',
        steps: [
          'Select one or more new cart lines.',
          'Tap Hold to mark them held (they stay on the check but are not sent).',
          'When ready, select held lines and tap Fire to send to kitchen.',
        ],
        image: 'cart-hold-fire.png',
        caption: 'Cart hold and fire actions.',
        fields: [
          { name: 'Hold', effect: 'Marks selected new lines as held; skips kitchen send until fire.' },
          { name: 'Fire', effect: 'Sends held lines to kitchen stages / KOT print.' },
        ],
      },
      {
        id: 'seats-copy',
        title: 'Seats and copy',
        intro: 'Seats split one table check across guests. Copy duplicates selected lines onto the current seat.',
        steps: [
          'Use the Seat control to switch seats or add a new seat.',
          'Select lines and tap Copy to duplicate them on the active seat.',
          'Send or pay when all seats are ready.',
        ],
        image: 'cart-seats-copy.png',
        caption: 'Seat selector and copy action.',
        fields: [
          { name: 'Seat', effect: 'Active guest seat; new lines attach to this seat.' },
          { name: 'Copy', effect: 'Duplicates selected cart lines onto the current seat.' },
        ],
      },
      {
        id: 'kot',
        title: 'Send to kitchen (KOT)',
        intro: 'To kitchen saves the order and routes new (non-held) lines to kitchen printers and boards.',
        steps: [
          'Confirm lines and seats.',
          'Tap To kitchen.',
          'New lines print/route per kitchen assignment; you return to the floor when tables are used.',
        ],
        image: 'cart-to-kitchen.png',
        caption: 'To kitchen action on the cart.',
        fields: [],
      },
    ],
  },

  payment: {
    sections: [
      {
        id: 'points',
        title: 'Points tender',
        intro: 'When a Points payment type exists, redeem loyalty points as tender on the check.',
        steps: [
          'Open Payment and select the Points payment type.',
          'Enter or confirm the points amount / value to redeem.',
          'Complete remaining balance with another tender if needed.',
        ],
        image: 'payment-points.png',
        caption: 'Points payment type on the tender panel.',
        fields: [
          { name: 'Points type', effect: 'Payment type with kind Points; converts points to currency per configuration.' },
        ],
      },
      {
        id: 'remote-nano',
        title: 'Remote / Nano payments',
        intro: 'Remote payment types open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.',
        steps: [
          'Select a Remote payment type configured with a gateway.',
          'Start the remote intent; show QR or phone prompt to the guest.',
          'Wait for paid status or tap Verify, then complete the check.',
        ],
        image: 'payment-remote.png',
        caption: 'Remote payment / Nano QR flow.',
        fields: [
          { name: 'Remote type', effect: 'Payment type kind Remote with gateway credentials from Manage.' },
          { name: 'Verify', effect: 'Polls gateway and appends payment when status is paid.' },
        ],
      },
      {
        id: 'skip-final-receipt',
        title: 'Skip final receipt',
        intro: 'Print options can skip the final receipt print on complete when the venue prefers digital-only or temp bills.',
        steps: [
          'Configure Settings → Print options (skip final receipt) if available.',
          'Complete payment as usual.',
          'Final receipt does not print when the option is enabled; temp/kitchen prints still follow their rules.',
        ],
        image: 'payment-skip-receipt.png',
        caption: 'Complete payment with print-options affecting final receipt.',
        fields: [],
      },
    ],
  },

  settings: {
    sections: [
      {
        id: 'backup',
        title: 'Backup and restore',
        steps: [
          'Open Settings → Backup / restore.',
          'Create a backup download or restore from a file when your role allows.',
          'Treat restore as destructive — confirm before overwriting.',
        ],
        image: 'settings-backup-restore.png',
        caption: 'Backup and restore card.',
        fields: [
          { name: 'Backup', effect: 'Exports a restore package for this venue/database scope.' },
          { name: 'Restore', effect: 'Imports a package; requires confirmation and appropriate permissions.' },
        ],
      },
      {
        id: 'branding-theme',
        title: 'Branding and theme',
        steps: [
          'Open Branding to set logo and guest-facing brand assets.',
          'Open Theme to pick light/dark or accent preferences for this terminal.',
          'Save each card when finished.',
        ],
        image: 'settings-branding-theme.png',
        caption: 'Branding and theme cards.',
        fields: [
          { name: 'Logo', effect: 'Uploaded mark used on receipts and customer display when enabled.' },
          { name: 'Theme', effect: 'Terminal UI theme preference.' },
        ],
      },
      {
        id: 'catalog-sync',
        title: 'Catalog sync',
        steps: [
          'Open Catalog sync when HQ/branch sync is enabled.',
          'Pull or push catalog updates per your topology.',
          'Reload cache after sync so Menu reflects changes.',
        ],
        image: 'settings-catalog-sync.png',
        caption: 'Catalog sync card.',
        fields: [],
      },
      {
        id: 'pos-mode',
        title: 'POS mode',
        steps: [
          'Open POS mode.',
          'Choose restaurant (floor) vs retail/quick preferences when offered.',
          'Save so this terminal opens the intended selling screen.',
        ],
        image: 'settings-pos-mode.png',
        caption: 'POS mode card.',
        fields: [
          { name: 'Mode', effect: 'Controls default selling UX (floor menu vs quick order emphasis).' },
        ],
      },
      {
        id: 'scale-barcode',
        title: 'Scale barcode',
        steps: [
          'Open Scale barcode.',
          'Configure PLU length, weight/price embedded barcode rules for Quick Order scans.',
          'Save and test with a sample scale label.',
        ],
        image: 'settings-scale-barcode.png',
        caption: 'Scale barcode parsing card.',
        fields: [
          { name: 'PLU length / format', effect: 'How embedded scale barcodes map to dishes and quantities.' },
        ],
      },
      {
        id: 'customer-display-card',
        title: 'Customer display',
        steps: [
          'Open Customer display (see Customer display chapter for full pairing steps).',
          'Enable and copy the pairing URL for the second screen.',
        ],
        image: 'settings-customer-display.png',
        caption: 'Customer display Settings card.',
        fields: [],
      },
      {
        id: 'license-card',
        title: 'License',
        steps: [
          'Open License (see License chapter).',
          'Activate with CRM key and secret when enforcement is enabled.',
        ],
        image: 'settings-license.png',
        caption: 'License Settings card.',
        fields: [],
      },
    ],
  },

  'settings-advanced': {
    sections: [
      {
        id: 'backup-adv',
        title: 'Backup and restore (admin)',
        steps: [
          'Administrators use Backup / restore for venue-wide disaster recovery.',
          'Schedule offline copies; restore only with change control.',
        ],
        image: 'settings-adv-backup.png',
        caption: 'Backup card for administrators.',
        fields: [],
      },
      {
        id: 'branding-adv',
        title: 'Branding / theme (admin)',
        steps: [
          'Set venue branding used on prints and guest display.',
          'Align theme with brand guidelines for front-of-house terminals.',
        ],
        image: 'settings-adv-branding.png',
        caption: 'Branding for administrators.',
        fields: [],
      },
      {
        id: 'number-policy',
        title: 'Number policy',
        intro: 'Controls invoice / order number sequences and formatting.',
        steps: [
          'Open Number policy.',
          'Set prefixes, padding, and reset rules for document numbers.',
          'Save before go-live so fiscal and accounting sequences stay stable.',
        ],
        image: 'settings-adv-number-policy.png',
        caption: 'Number policy card.',
        fields: [
          { name: 'Prefix / padding', effect: 'How new invoice numbers are generated.' },
          { name: 'Reset rule', effect: 'When sequences reset (never, daily, yearly).' },
        ],
      },
      {
        id: 'pos-mode-adv',
        title: 'POS mode and scale barcode',
        steps: [
          'Confirm POS mode and scale barcode for retail terminals.',
          'Document which devices use Quick Order vs floor Menu.',
        ],
        image: 'settings-adv-pos-mode.png',
        caption: 'POS mode / scale settings for admins.',
        fields: [],
      },
    ],
  },

  closing: {
    sections: [
      {
        id: 'qr-self-order',
        title: 'QR / self-order in closing',
        intro: 'When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.',
        steps: [
          'Complete the normal cash and payment sections.',
          'Review any QR / self-order totals called out on Closing.',
          'Ensure open guest orders are paid or voided before Complete.',
        ],
        image: 'closing-qr-section.png',
        caption: 'Closing screen with QR / self-order consideration.',
        fields: [],
      },
    ],
  },

  session: {
    sections: [
      {
        id: 'performance-notes',
        title: 'Clock performance notes',
        intro: 'Managers can record performance notes tied to a clock session for coaching and HR follow-up.',
        steps: [
          'Open Clock for the user/session.',
          'Add a performance note when the control is available.',
          'Save — notes appear in HR performance views when linked.',
        ],
        image: 'session-performance-notes.png',
        caption: 'Performance notes on the clock screen.',
        fields: [
          { name: 'Note', effect: 'Free-text coaching or incident note stored against the time entry / session.' },
        ],
      },
    ],
  },

  'accounts-ledgers': {
    sections: [
      {
        id: 'customer-statement',
        title: 'Customer statement',
        intro: 'AR statement for a customer account: opening balance, movements, closing balance.',
        steps: [
          'Open Accounts → Customer statement.',
          'Select account code / customer and date range.',
          'Review lines and print or export when needed.',
        ],
        image: 'accounts-customer-statement.png',
        caption: 'Customer statement tab.',
        fields: [
          { name: 'Account', effect: 'Customer / AR account to statement.' },
          { name: 'Date range', effect: 'Period for opening/closing balance and lines.' },
        ],
      },
      {
        id: 'supplier-statement',
        title: 'Supplier statement',
        intro: 'AP statement for a supplier account.',
        steps: [
          'Open Accounts → Supplier statement.',
          'Select supplier account and period.',
          'Reconcile against vendor invoices and payments.',
        ],
        image: 'accounts-supplier-statement.png',
        caption: 'Supplier statement tab.',
        fields: [
          { name: 'Account', effect: 'Supplier / AP account to statement.' },
          { name: 'Date range', effect: 'Statement period.' },
        ],
      },
    ],
  },

  'inventory-items': {
    sections: [
      {
        id: 'master-crosslink',
        title: 'Link to units and suppliers',
        intro: 'Item forms depend on Units and Suppliers master data. Create those first (Inventory → Units / Suppliers).',
        steps: [
          'Ensure units and suppliers exist (see Units and suppliers chapter).',
          'On the item form, pick stock unit and default supplier when purchasing.',
          'Save — purchases and recipes resolve against these references.',
        ],
        image: 'inventory-items-master-link.png',
        caption: 'Item form referencing units/suppliers.',
        fields: [
          { name: 'Unit', effect: 'Stock unit of measure from Units master.' },
          { name: 'Supplier', effect: 'Optional default vendor from Suppliers master.' },
        ],
      },
    ],
  },

  integrations: {
    sections: [
      {
        id: 'fbr',
        title: 'FBR (fiscal)',
        intro: 'Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.',
        steps: [
          'Open Integrations → Providers and enable FBR.',
          'Configure credentials and device mapping on Configuration.',
          'Pay a test order and confirm fiscal invoice / QR on the receipt path.',
          'Use Queue to retry failed submissions.',
        ],
        image: 'integrations-fbr.png',
        caption: 'FBR provider configuration.',
        fields: [
          { name: 'Credentials / POS ID', effect: 'FBR device and auth fields required for submission.' },
        ],
      },
      {
        id: 'pra',
        title: 'PRA (fiscal)',
        steps: [
          'Enable PRA on Providers.',
          'Enter PRA credentials and mappings.',
          'Settle an order and verify fiscal status; retry from Queue if needed.',
        ],
        image: 'integrations-pra.png',
        caption: 'PRA provider configuration.',
        fields: [],
      },
      {
        id: 'kra',
        title: 'KRA (fiscal)',
        intro: 'Kenya KRA fiscal device integration, including item sync and overrides when configured.',
        steps: [
          'Enable KRA and open Configuration.',
          'Sync items/devices as required by the provider panel.',
          'Pay an order and confirm fiscal response; use overrides only when policy allows.',
        ],
        image: 'integrations-kra.png',
        caption: 'KRA provider configuration.',
        fields: [
          { name: 'Item sync', effect: 'Pushes sellable items to the fiscal device catalog.' },
          { name: 'Overrides', effect: 'Admin-only adjustments when the device requires manual correction.' },
        ],
      },
      {
        id: 'quickbooks',
        title: 'QuickBooks',
        steps: [
          'Enable QuickBooks and connect OAuth / company.',
          'Map accounts and tax codes.',
          'Run sync and monitor Health / Queue.',
        ],
        image: 'integrations-quickbooks.png',
        caption: 'QuickBooks configuration.',
        fields: [],
      },
      {
        id: 'internals-queue',
        title: 'Internal providers and queue',
        steps: [
          'Review internal logging / accounting event providers on Providers.',
          'Open Queue for pending, retrying, and failed outbound jobs.',
          'Fix configuration, then retry failed jobs.',
        ],
        image: 'integrations-queue-deep.png',
        caption: 'Integration queue detail.',
        fields: [],
      },
    ],
  },

  'reports-ops': {
    sections: [
      {
        id: 'category-map',
        title: 'Operations report categories',
        intro: 'Reports hub groups operational packs: sales, products, payments, staff, and more.',
        steps: [
          'Open Reports from the sidebar.',
          'Pick a category tile (e.g. Sales, Product mix, Payments).',
          'Open a sub-report, set filters, and run/print.',
        ],
        image: 'reports-ops-categories.png',
        caption: 'Operations reports category hub.',
        fields: [],
      },
      {
        id: 'sample-sales',
        title: 'Sample: sales report',
        steps: [
          'Open a Sales category report.',
          'Set business date or range.',
          'Run and review totals before printing.',
        ],
        image: 'reports-ops-sales.png',
        caption: 'Sample sales report view.',
        fields: [],
      },
    ],
  },

  'reports-admin': {
    sections: [
      {
        id: 'admin-category-map',
        title: 'Administrator report packs',
        intro: 'Admin packs include fiscal, inventory valuation, and compliance-oriented reports.',
        steps: [
          'Open Reports with an admin role.',
          'Browse administrator categories (Orders fiscal, inventory, audit).',
          'Open one pack, filter, and export/print.',
        ],
        image: 'reports-admin-categories.png',
        caption: 'Administrator reports categories.',
        fields: [],
      },
      {
        id: 'sample-fiscal',
        title: 'Sample: Order fiscal report',
        steps: [
          'Open Order Fiscal (or equivalent) under Orders.',
          'Filter by date and provider (FBR/PRA/KRA).',
          'Inspect fiscal invoice numbers, status, and errors.',
        ],
        image: 'reports-admin-fiscal.png',
        caption: 'Order fiscal report sample.',
        fields: [],
      },
    ],
  },

  'admin-payments': {
    sections: [
      {
        id: 'points-type',
        title: 'Points payment type',
        steps: [
          'Open Manage → Payment types → Add.',
          'Set kind to Points and configure conversion / naming.',
          'Save — Points appears on Payment and Quick Order.',
        ],
        image: 'admin-payments-points-form.png',
        caption: 'Payment type form with Points kind.',
        fields: [
          { name: 'Kind: Points', effect: 'Enables loyalty points tender behavior.' },
          { name: 'Name', effect: 'Label on the tender panel.' },
        ],
      },
      {
        id: 'remote-credentials',
        title: 'Remote gateway credentials',
        intro: 'Remote kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).',
        steps: [
          'Add or edit a payment type with kind Remote.',
          'Choose gateway (Nano, Stripe, M-Pesa, …).',
          'Fill credentials and test on a low-value order.',
        ],
        image: 'admin-payments-remote-form.png',
        caption: 'Remote payment type credentials.',
        fields: [
          { name: 'Gateway', effect: 'Remote adapter used at payment time.' },
          { name: 'API keys / account', effect: 'Provider secrets stored on the payment type.' },
        ],
      },
    ],
  },

  'admin-overview': {
    sections: [
      {
        id: 'new-tabs',
        title: 'Additional Manage tabs',
        intro: 'Beyond menus and users, Manage includes Availability, QR Ordering, Security alerts, and Catalog publish (when enabled).',
        steps: [
          'Scroll the Manage tab bar to find Availability, QR Ordering, Security alerts.',
          'Open Catalog publish only when your build shows the tab.',
          'See the dedicated chapters for each tab.',
        ],
        image: 'admin-tabs-wave11.png',
        caption: 'Manage tab bar including Wave 11 tabs.',
        fields: [],
      },
    ],
  },
};

export const WAVE11_NEW_KEYS = [
  'quick-order',
  'customer-display',
  'ai-assistant',
  'license',
  'admin-qr-ordering',
  'admin-availability',
  'admin-security',
  'admin-catalog-publish',
  'inventory-master',
];

export const WAVE11_EXPAND_KEYS = [
  'cart',
  'payment',
  'settings',
  'settings-advanced',
  'closing',
  'session',
  'accounts-ledgers',
  'inventory-items',
  'integrations',
  'reports-ops',
  'reports-admin',
  'admin-payments',
  'admin-overview',
];
