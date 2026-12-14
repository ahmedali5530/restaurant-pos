/**
 * Wave 11 — How-to / end-to-end English chapters.
 * Steps cross Manage → Settings → FOH (or Inventory / HR / Integrations).
 */

/** @type {Record<string, { title: string, intro: string, sections: any[] }>} */
export const WAVE11_HOWTO_EN = {
  'howto-printers': {
    title: 'How to: Printers end-to-end',
    intro:
      'Create printers in Manage, define print layouts, attach printers to kitchens, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Printers and print settings, Kitchens, and Settings chapters for field detail.',
    sections: [
      {
        id: 'step-add-printer',
        title: 'Step 1 — Add a printer in Manage',
        steps: [
          'Open Manage → Printers.',
          'Add a printer with name, type, and connection (IP/port or USB).',
          'Use Test print to confirm the device responds.',
        ],
        image: 'howto-printers-manage.png',
        caption: 'Manage → Printers — create and test.',
        fields: [
          { name: 'Name / Type / Address', effect: 'Stored printer record reused by kitchens and Settings.' },
        ],
      },
      {
        id: 'step-print-settings',
        title: 'Step 2 — Print settings (document types)',
        steps: [
          'Open Manage → Print settings.',
          'Configure Temp, Final, Kitchen, Summary, and Delivery templates as needed.',
          'Save each type you use.',
        ],
        image: 'howto-printers-print-settings.png',
        caption: 'Manage → Print settings templates.',
        fields: [],
      },
      {
        id: 'step-kitchen-attach',
        title: 'Step 3 — Attach printer to a kitchen',
        steps: [
          'Open Manage → Kitchens and edit (or create) a kitchen.',
          'Assign the printer for kitchen tickets.',
          'Confirm categories/dishes route to this kitchen.',
        ],
        image: 'howto-printers-kitchen.png',
        caption: 'Kitchen form with printer attached.',
        fields: [
          { name: 'Printer', effect: 'Kitchen KOT device; uses the Manage printer record.' },
        ],
      },
      {
        id: 'step-settings-assign',
        title: 'Step 4 — Assign print types in Settings',
        steps: [
          'Open Settings → Default printers.',
          'Optionally enable system printers for this browser.',
          'Assign printers for temp, final, refund, delivery, and summary for this terminal/user.',
          'Save.',
        ],
        image: 'howto-printers-settings.png',
        caption: 'Settings → printers assignment card.',
        fields: [
          { name: 'Temp / Final / Refund / Delivery / Summary', effect: 'Which physical printer handles each job type on this device.' },
        ],
      },
      {
        id: 'step-verify',
        title: 'Step 5 — Verify with KOT or bill',
        steps: [
          'Open Menu, add a dish that routes to the kitchen, tap To kitchen — confirm KOT prints.',
          'Or open Payment and print temp / complete for final receipt.',
          'If nothing prints, re-check kitchen printer, Settings assignment, and Test print.',
        ],
        image: 'howto-printers-verify.png',
        caption: 'FOH verify — send to kitchen or print bill.',
        fields: [],
      },
    ],
  },

  'howto-kitchen': {
    title: 'How to: Kitchen stations',
    intro: 'Create a kitchen, define workflow stages, assign menu routing and printers, then run a ticket on the Kitchen board.',
    sections: [
      {
        id: 'step-create',
        title: 'Step 1 — Create kitchen and workflow',
        steps: [
          'Manage → Kitchens → Add kitchen (name, printer).',
          'Manage → Workflows → define stages (e.g. New → Preparing → Ready).',
          'Link the workflow to the kitchen.',
        ],
        image: 'howto-kitchen-create.png',
        caption: 'Kitchen and workflow setup.',
        fields: [],
      },
      {
        id: 'step-route',
        title: 'Step 2 — Route categories or dishes',
        steps: [
          'On the kitchen (or dish/category), assign which items print/route here.',
          'Reload cache on Settings so floor sees routing.',
        ],
        image: 'howto-kitchen-route.png',
        caption: 'Routing dishes/categories to the kitchen.',
        fields: [],
      },
      {
        id: 'step-board',
        title: 'Step 3 — Complete a ticket on the board',
        steps: [
          'From Menu, send an item To kitchen.',
          'Open Kitchen in the sidebar, select the station.',
          'Move the ticket through stages until done.',
        ],
        image: 'howto-kitchen-board.png',
        caption: 'Kitchen board with a live ticket.',
        fields: [],
      },
    ],
  },

  'howto-floors-dinein': {
    title: 'How to: Floors and dine-in',
    intro: 'Build floors and tables, enable table selection, take a dine-in order, and pay.',
    sections: [
      {
        id: 'step-floor',
        title: 'Step 1 — Floors and tables',
        steps: [
          'Manage → Floors → add a floor.',
          'Manage → Tables → add tables with covers capacity.',
          'Reload cache.',
        ],
        image: 'howto-floors-setup.png',
        caption: 'Floors and tables in Manage.',
        fields: [],
      },
      {
        id: 'step-settings',
        title: 'Step 2 — Table selection Settings',
        steps: [
          'Settings → ensure table selection is not hidden.',
          'Staff open Menu to the floor plan.',
        ],
        image: 'howto-floors-settings.png',
        caption: 'Table selection visible for dine-in.',
        fields: [],
      },
      {
        id: 'step-order-pay',
        title: 'Step 3 — Order and pay',
        steps: [
          'Tap a table, enter covers if prompted, add dishes.',
          'To kitchen and/or Pay now → Complete.',
        ],
        image: 'howto-floors-order.png',
        caption: 'Dine-in order on a table.',
        fields: [],
      },
    ],
  },

  'howto-users-roles': {
    title: 'How to: Users and roles',
    intro: 'Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions.',
    sections: [
      {
        id: 'step-role',
        title: 'Step 1 — Role and modules',
        steps: [
          'Manage → Users → Roles → Add.',
          'Enable modules/tabs the role may access.',
          'Save the role.',
        ],
        image: 'howto-users-role.png',
        caption: 'Role form with module matrix.',
        fields: [],
      },
      {
        id: 'step-user',
        title: 'Step 2 — User, PIN, shift',
        steps: [
          'Users tab → Add user; set role, PIN/password.',
          'Shifts tab → create shift hours if used.',
          'Assign shift on the user when required.',
        ],
        image: 'howto-users-user.png',
        caption: 'User form and shift assignment.',
        fields: [],
      },
      {
        id: 'step-login',
        title: 'Step 3 — Login and confirm',
        steps: [
          'Log out and sign in with the new PIN.',
          'Confirm sidebar only shows allowed modules.',
          'Attempt a restricted action to verify PIN gates.',
        ],
        image: 'howto-users-login.png',
        caption: 'Login as the new user.',
        fields: [],
      },
    ],
  },

  'howto-remote-payments': {
    title: 'How to: Remote payments',
    intro: 'Configure a Remote payment type with gateway credentials, then take a remote payment on a check.',
    sections: [
      {
        id: 'step-type',
        title: 'Step 1 — Payment type + gateway',
        steps: [
          'Manage → Payment types → Add kind Remote.',
          'Choose gateway (e.g. Nano, Stripe) and enter credentials.',
          'Link taxes/discounts if the type requires them.',
        ],
        image: 'howto-remote-type.png',
        caption: 'Remote payment type in Manage.',
        fields: [],
      },
      {
        id: 'step-pay',
        title: 'Step 2 — Take payment on a check',
        steps: [
          'Open Payment on an order.',
          'Select the Remote type, start intent, show QR/prompt.',
          'Verify paid status and Complete.',
        ],
        image: 'howto-remote-pay.png',
        caption: 'Remote tender on the payment screen.',
        fields: [],
      },
    ],
  },

  'howto-discounts-coupons': {
    title: 'How to: Discounts and coupons',
    intro: 'Create discount rules and permissions, add a coupon, apply at payment, and review in reports.',
    sections: [
      {
        id: 'step-rules',
        title: 'Step 1 — Discount rules and permissions',
        steps: [
          'Manage → Discounts → Rules / Reasons / Permissions.',
          'Create a discount category/rule and who may apply it.',
        ],
        image: 'howto-discounts-rules.png',
        caption: 'Discount rules and permissions.',
        fields: [],
      },
      {
        id: 'step-coupon',
        title: 'Step 2 — Coupon and apply',
        steps: [
          'Manage → Coupons → Add code and value.',
          'On Payment, open Coupon, enter code, Apply.',
          'Complete payment; check discount reports.',
        ],
        image: 'howto-discounts-apply.png',
        caption: 'Coupon applied on payment.',
        fields: [],
      },
    ],
  },

  'howto-qr-ordering': {
    title: 'How to: QR ordering',
    intro: 'Configure QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing.',
    sections: [
      {
        id: 'step-config',
        title: 'Step 1 — Configure QR Ordering',
        steps: [
          'Manage → QR Ordering → enable and set menu/options.',
          'Copy a table QR URL.',
        ],
        image: 'howto-qr-config.png',
        caption: 'QR Ordering configuration.',
        fields: [],
      },
      {
        id: 'step-guest',
        title: 'Step 2 — Guest order → Orders → Closing',
        steps: [
          'Open the URL as a guest and place an order.',
          'On POS Orders, fulfill/pay the check.',
          'On Closing, confirm self-order totals before Complete.',
        ],
        image: 'howto-qr-flow.png',
        caption: 'Guest order appearing on Orders.',
        fields: [],
      },
    ],
  },

  'howto-closing-cycle': {
    title: 'How to: Closing cycle',
    intro: 'Set business-day cycle and number policy, operate the day, then complete Closing.',
    sections: [
      {
        id: 'step-settings',
        title: 'Step 1 — Cycle and number policy',
        steps: [
          'Settings → Closing cycle — set start/end for overnight venues.',
          'Settings → Number policy — invoice sequences.',
          'Save both.',
        ],
        image: 'howto-closing-settings.png',
        caption: 'Closing cycle and number policy.',
        fields: [],
      },
      {
        id: 'step-complete',
        title: 'Step 2 — Operate and complete Closing',
        steps: [
          'Sell through the business day.',
          'Open Closing — count cash, expenses, payments.',
          'Save draft or Complete when balanced.',
        ],
        image: 'howto-closing-complete.png',
        caption: 'Closing complete actions.',
        fields: [],
      },
    ],
  },

  'howto-tips': {
    title: 'How to: Tips and distribution',
    intro: 'Define tip weights, take tip at payment, then settle on Tip distribution.',
    sections: [
      {
        id: 'step-define',
        title: 'Step 1 — Tips definition',
        steps: [
          'Manage → Users → Tips definition.',
          'Set role (and optional user) weights.',
        ],
        image: 'howto-tips-define.png',
        caption: 'Tips definition panel.',
        fields: [],
      },
      {
        id: 'step-pay-distribute',
        title: 'Step 2 — Tip at payment and distribute',
        steps: [
          'On Payment, set Tip and Complete.',
          'Open Tip distribution — filter shift/date and settle.',
        ],
        image: 'howto-tips-distribute.png',
        caption: 'Tip distribution screen.',
        fields: [],
      },
    ],
  },

  'howto-delivery': {
    title: 'How to: Delivery',
    intro: 'Configure delivery settings and areas, take a delivery order, charge, and print.',
    sections: [
      {
        id: 'step-config',
        title: 'Step 1 — Delivery settings and areas',
        steps: [
          'Open Delivery → Settings / Areas.',
          'Define zones, fees, and map options.',
        ],
        image: 'howto-delivery-config.png',
        caption: 'Delivery areas and settings.',
        fields: [],
      },
      {
        id: 'step-order',
        title: 'Step 2 — Delivery order and print',
        steps: [
          'Create a delivery order type check with address/phone.',
          'Apply delivery charges, pay, print delivery slip.',
        ],
        image: 'howto-delivery-order.png',
        caption: 'Delivery order flow.',
        fields: [],
      },
    ],
  },

  'howto-fiscal': {
    title: 'How to: Fiscal integrations',
    intro: 'Enable FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off.',
    sections: [
      {
        id: 'step-enable',
        title: 'Step 1 — Enable and configure',
        steps: [
          'Integrations → enable FBR, PRA, or KRA.',
          'Configuration → credentials and item/device sync.',
        ],
        image: 'howto-fiscal-config.png',
        caption: 'Fiscal provider configuration.',
        fields: [],
      },
      {
        id: 'step-pay-queue',
        title: 'Step 2 — Pay and queue retry',
        steps: [
          'Pay an order; confirm fiscal invoice/QR when required.',
          'Integrations → Queue → retry failures after fixing config.',
        ],
        image: 'howto-fiscal-queue.png',
        caption: 'Fiscal queue retry.',
        fields: [],
      },
    ],
  },

  'howto-inventory-production': {
    title: 'How to: Recipe to production',
    intro: 'Units/suppliers/items → recipe → production run → kitchen reconciliation.',
    sections: [
      {
        id: 'step-master',
        title: 'Step 1 — Master data and recipe',
        steps: [
          'Inventory → Units / Suppliers / Items.',
          'Recipes → create recipe linking finished item to ingredients.',
        ],
        image: 'howto-inv-recipe.png',
        caption: 'Recipe setup from master data.',
        fields: [],
      },
      {
        id: 'step-produce',
        title: 'Step 2 — Production and reconciliation',
        steps: [
          'Production → run a batch; review history.',
          'Kitchen reconciliation → generate, count, verify.',
        ],
        image: 'howto-inv-production.png',
        caption: 'Production run and reconciliation.',
        fields: [],
      },
    ],
  },

  'howto-hr-payroll': {
    title: 'How to: Hire to payroll',
    intro: 'Cost center → employee → pay profile/rules → attendance → payroll period/run.',
    sections: [
      {
        id: 'step-hire',
        title: 'Step 1 — Organization and employee',
        steps: [
          'HR → Cost centers, Departments/Positions as needed.',
          'Employees → Add with pay profile link.',
          'Pay → profiles and rules.',
        ],
        image: 'howto-hr-hire.png',
        caption: 'Employee and pay profile setup.',
        fields: [],
      },
      {
        id: 'step-payroll',
        title: 'Step 2 — Attendance to payroll run',
        steps: [
          'Attendance / leave as the period progresses.',
          'Payroll → open period → create run → review adjustments → finalize.',
        ],
        image: 'howto-hr-payroll.png',
        caption: 'Payroll period and run.',
        fields: [],
      },
    ],
  },

  'howto-customer-display': {
    title: 'How to: Customer display',
    intro: 'Enable customer display in Settings, launch/pair the second screen, show live cart totals.',
    sections: [
      {
        id: 'step-enable',
        title: 'Step 1 — Settings and ads',
        steps: [
          'Settings → Customer display → enable, configure idle ads.',
          'Copy pairing URL.',
        ],
        image: 'howto-cd-settings.png',
        caption: 'Customer display settings.',
        fields: [],
      },
      {
        id: 'step-pair',
        title: 'Step 2 — Pair and show cart',
        steps: [
          'Open pairing URL on the second browser/monitor.',
          'Add items on POS — display updates lines and total.',
        ],
        image: 'howto-cd-paired.png',
        caption: 'Paired customer display with live cart.',
        fields: [],
      },
    ],
  },
};

export const WAVE11_HOWTO_KEYS = Object.keys(WAVE11_HOWTO_EN);
