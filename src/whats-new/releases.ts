export interface ReleaseNotes {
  date: string
  title?: string
  items: string[]
}

/** Newest-first release notes shown in the What's New dialog. */
export const RELEASES: ReleaseNotes[] = [
  {
    date: '2027-01-02',
    title: 'Inventory and HR dashboards',
    items: [
      'The Inventory tab now shows stock value, shortages, latest consumption, and replenishment insights, plus remaining quantity in each store.',
      'The HR dashboard groups attendance, exceptions, department coverage, labor cost, and upcoming shifts so managers can see what needs action.',
    ],
  },
  {
    date: '2027-01-02',
    title: 'License date format',
    items: [
      'The product license settings card, activation screen, and grace banner show expiry and refresh times in the restaurant date and time format.',
    ],
  },
  {
    date: '2027-01-01',
    title: 'Piper voice replies',
    items: [
      'WhatsApp voice replies now use Piper: Fasih for Urdu, Aegis for a female Urdu voice, and Amy for English.',
      'TinyASR can transcribe Urdu voice notes and auto-detects Urdu separately from Hindi. Piper speaks Urdu when the reply text is written in Urdu script.',
      'WhatsApp understands typed Urdu such as مینو, ہیلپ, and ڈیلیوری, and answers in Urdu so the spoken reply uses the Urdu Piper voice.',
      'WhatsApp can interpret mixed requests such as delivery to an address, multi-item Roman or Urdu-script orders, quantity corrections, and dietary recommendations. If the rules cannot map the message, Kashif rewrites it onto the live menu. Allergen answers use only dishes that have allergen tags.',
      'WhatsApp answers “do you have soups?” from the menu, and a generic pizza ask lists the pizzas instead of picking one. Checkout follows delivery hours, minimum order, charges, and delivery time, shows whether prices include tax, then asks for the payment type and applies the tax attached to it.',
      'WhatsApp lists matching dishes for category asks such as Burgers, including Roman Urdu questions like “Aap ke paas kn kn se burger hain?”.',
      'WhatsApp checks delivery availability and delivery time at the start of the chat, and again before more items, instead of only at confirm.',
      'WhatsApp understands mixed Urdu and English voice requests such as “menu share karo” and “delivery chahiye, menu dikhao”, and keeps Urdu dish words intact while matching.',
      'WhatsApp can take one mixed message with delivery, address, dishes, and a requested time. Kashif normalizes it onto the menu, then the order flow asks only for anything still unclear.',
      'WhatsApp sends every conversational message to Kashif with the cart, pending choice, delivery charges, hours, and recent chat. Questions such as “delivery charges kya hain” are answered from the live delivery settings.',
      'WhatsApp can take a greeting plus two dishes in one Roman Urdu line, such as palak paneer and dip sauce for home delivery, and 1, 2 adds both listed dishes.',
      'WhatsApp treats “not too spicy” as a mild recommendation, maps a misspelled chicken burger with notes and fries, answers pizza price questions with the large size, and lists dishes under a budget such as 500 or 700.',
      'WhatsApp cart lines keep dish comments such as no mayo, no onion, or extra cheese, including a later note on the last item, and those comments go to the kitchen ticket.',
      'After a WhatsApp budget, category, or recommendation list, replies such as add all, add everything, sab, or سب add every listed dish to the cart.',
    ],
  },
  {
    date: '2027-01-01',
    title: 'Remote order catch-up',
    items: [
      'Delivery and kitchen boards stop re-querying open WhatsApp and delivery tickets in a loop after each local refresh.',
    ],
  },
  {
    date: '2027-01-01',
    title: 'Frosted sidebars',
    items: [
      'Section flyouts sit on a frosted background that rotates between a generated primary-color gradient and any images set in Settings → Appearance.',
    ],
  },
  {
    date: '2027-01-01',
    title: 'Dish notes, WhatsApp menu, and voice orders',
    items: [
      'Dishes can store a guest-facing description and allergen tags. The same fields show on the dish form, QR table ordering, and the delivery menu.',
      'WhatsApp MENU uses the delivery menu when one is set, including price overrides, short descriptions, and allergens.',
      'Guests can ask for best sellers or recommendations. WhatsApp replies from recent paid-order counts, or featured dishes when there is no sales history.',
      'WhatsApp voice notes are transcribed with TinyASR and then follow the same text ordering flow. Replies always go out as text, and as a voice note when a local TTS engine is available.',
      'Spoken orders such as “chicken wings six piece” or “second one” now match the menu. When a voice note is still unclear, Kashif rewrites it onto a live dish name if AI is enabled.',
      'WhatsApp asks Delivery or Takeaway right after the greeting. Delivery needs an address, a location pin, or a Maps link, and only starts when the drop is inside Delivery → Areas. After CONFIRM, later replies show the cart and total only.',
      'WhatsApp upsell replies such as “yes please add it” or “alright” now count as YES.',
      'WhatsApp View customer, and the name on an open chat, now show the same full customer profile and analytics as Customer Analytics.',
    ],
  },
  {
    date: '2026-12-31',
    title: 'Wrapping toolbars',
    items: [
      'List and report toolbars wrap onto extra lines on small screens so search and action buttons stay reachable.',
      'On small screens, Summary stacks the calendar above the daily sales report so the report stays visible.',
      'Closing terminals, the Reports picker, Balance Sheet, Profit & Loss, and Cash Flow stack their panels on small screens so the content stays readable.',
    ],
  },
  {
    date: '2026-12-31',
    title: 'Compact mobile buttons',
    items: [
      'On mobile screens, buttons that include an icon hide the label and keep the icon so toolbars and action rows fit the smaller width.',
    ],
  },
  {
    date: '2026-12-31',
    title: 'Assistant pin and export',
    items: [
      'The AI assistant can pin to the page as a 480px column, expand to 700px, and go fullscreen on smaller screens. Unpin returns the floating panel.',
      'Each assistant answer can be copied, or saved as an image or PDF. The panel header can export the conversation as PDF or Excel.',
    ],
  },
  {
    date: '2026-12-30',
    title: 'Manrope and Inter',
    items: [
      'Page titles, card titles, and table headers now use Manrope. Body text, labels, and controls use Inter.',
    ],
  },
  {
    date: '2026-12-30',
    title: 'Outline icons',
    items: [
      'App icons now use the outline Phosphor set at a slightly larger size, so buttons, the sidebar, and POS actions stay easy to read.',
    ],
  },
  {
    date: '2026-12-30',
    title: 'Customer analytics',
    items: [
      'Reports → Sales → Customer Analytics ranks guests by paid visits, spend, last order, frequency, and top dish.',
      'Loyalty → Customers has an Analytics action that opens that guest’s order types, top dishes, and recent orders.',
      'AI Report and Kashif answer customer frequency, sales by order type, and top dishes from live paid orders.',
    ],
  },
  {
    date: '2026-12-30',
    title: 'Customer import, reservations, and WhatsApp bookings',
    items: [
      'Loyalty → Customers can import and export guests. Points stay on the ledger and are not overwritten by a file.',
      'Loyalty → Reservations lists table bookings. Staff can confirm, cancel, seat, or mark a no-show, and assign a table later.',
      'WhatsApp POINTS replies with the loyalty balance. RESERVE asks for party size and time, then leaves a pending booking for staff.',
    ],
  },
  {
    date: '2026-12-30',
    title: 'Loyalty groups, campaigns, and feedback detail',
    items: [
      'Loyalty group forms can add and remove members, not just name the group.',
      'Campaigns can be edited or deleted, and one send can use SMS, email, and WhatsApp together.',
      'A feedback response opens the full answers, table, rating, and time instead of only the inbox summary.',
      'Printing feedback QR codes or a customer loyalty card now opens the printable page instead of a blank tab.',
    ],
  },
  {
    date: '2026-12-29',
    title: 'Loyalty points, groups, campaigns, and QR feedback',
    items: [
      'Loyalty now has a program page for earn rate, minimum redeem, card prefix, and Google review URL, plus a manual points adjustment.',
      'Customers get a loyalty card number and printable QR. Attach a guest at the till by phone, name, or card, including a scanned LOYALTY: code.',
      'Named customer groups can be assigned on the customer. The group tag still drives existing discounts.',
      'The Points tender converts wallet points to money, requires an attached customer, and caps the line at the remaining due and the wallet. After payment, points are earned only on cash, card, and remote amounts. Refunds reverse earn and restore redeemed points.',
      'Loyalty → Campaigns sends opt-in SMS, email, or WhatsApp messages to a group. WhatsApp can use an approved template name.',
      'Loyalty → Feedback builds guest forms by hand or with Kashif, prints a QR, and lists responses. Guests open the form on their phone from the printed code.',
    ],
  },
  {
    date: '2026-12-29',
    title: 'Live automation rules stay always-on',
    items: [
      'Live automation rules no longer show Run now. They keep watching while enabled and deliver when a finding appears.',
      'Confirming a live purchase proposal now saves the draft purchases as the signed-in user.',
    ],
  },
  {
    date: '2026-12-27',
    title: 'Database export without the Surreal CLI',
    items: [
      'Settings → Database backup can export and restore the full database even when the gateway image does not include the Surreal CLI binary.',
    ],
  },
  {
    date: '2026-12-26',
    title: 'Delivery and takeaway tickets on Orders',
    items: [
      'Open delivery, WhatsApp, and takeaway tickets show on the Orders screen even when staff can only see their own checks.',
      'WhatsApp orders take the same daily invoice number as the till, instead of the old sequential order id.',
      'Takeaway tickets in the delivery popup can be paid after they are accepted.',
      'Automation rules can subscribe to WhatsApp events: a new conversation, an inbound message, a WhatsApp order, and accepted, ready, out-for-delivery, or cancelled progress.',
      'Dishes that still stored old KRA fiscal fields can be saved again after those leftover values are cleared.',
      'Opening a protected Manage page asks for manager approval again when you move to another page or come back, instead of staying unlocked after the first PIN.',
      'Automation rules can stay live: if a live rule is enabled, the system keeps watching sync conflicts, reorder levels, recipe stock, excessive voids/discounts/refunds, and security anomalies, then notifies the chosen channels. Purchase and dish-availability changes still wait in the inbox until someone confirms.',
    ],
  },
  {
    date: '2026-12-25',
    title: 'Visual menu designer',
    items: [
      'Manage → Dishes includes a Menu designer button that opens a full-screen POS-style layout: drag categories and dishes to set order, and set colors, backgrounds, and photos.',
      'Menu and Quick Order show the category and dish colors saved in the designer.',
      'New dishes get the next priority in their category automatically, including AI import when priority is left blank.',
    ],
  },
  {
    date: '2026-12-25',
    title: 'Page titles inside cards',
    items: [
      'Manage, Inventory, HR, Accounts, and Integrations now show the current page title inside the page card.',
      'Reports cards use the same title style as Settings.',
      'Mini sidebar icons show their names on hover. Flyout items keep their labels without extra tooltips.',
      'Saving WhatsApp settings no longer fails with an authentication error.',
      'WhatsApp pair and log out now use the signed-in POS session when the sidecar API key is missing or rejected.',
      'WhatsApp reconnects after a sidecar restart instead of staying stuck on a leftover browser profile lock.',
      'WhatsApp auto-reply now answers customer chats that arrive with a privacy ID instead of a phone number.',
      'Customers can order dishes on WhatsApp after MENU, including size, cart, confirm, and cancel.',
      'WhatsApp conversation list and thread colors now follow the POS theme.',
      'Printer and automation rule changes now require the matching Manage permission, including saves from the form and Kashif.',
      'Registered customers are listed under Loyalty, and their name, number, email, and address can be updated later. The order customer screen also shows saved customers and lets staff edit those details.',
      'Loyalty holds the customer directory and WhatsApp conversation threads. Pairing and auto-reply stay in Integrations.',
      'The WhatsApp inbox fills the Loyalty screen. Staff can take a chat and reply, block a contact, view or add the customer, and see unread counts and message times.',
      'Gateway clock-rollback lock keeps a 30-minute skew window when Docker leaves the skew setting empty, so a correct system clock stays unlocked through normal jitter.',
      'The on-screen keyboard now opens only on Menu, Quick order, Orders, and Kitchen. Back-office screens use the regular keyboard.',
      'WhatsApp ordering now remembers the customer, can repeat the last order, change or remove cart lines, offer extras, and place a kitchen ticket after Delivery or Takeaway.',
      'WhatsApp takeaway and delivery tickets appear on Kitchen and in the incoming order popup. First-time customers wait for staff to accept; returning customers are accepted automatically.',
      'A WhatsApp conversation lists the customer’s recent orders.',
      'Customers who order on WhatsApp are messaged when the ticket is accepted, ready, out for delivery, or cancelled. The same progress notices can later go out on Telegram or other chat channels.',
    ],
  },
  {
    date: '2026-12-25',
    title: 'Shared cards on section screens',
    items: [
      'Manage, Inventory, HR, Accounts, Integrations, Reports, and Tips now use the same rounded, padded cards as Settings.',
      'List tables stay inside one page card, and compact tiles keep a denser padding so KPIs remain easy to scan.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Faster overlays and consistent labels and cards',
    items: [
      'Dialogs, menus, the section flyout, and the inbox open and close with the same short motion.',
      'Form labels share one size and spacing, and settings and order cards use the same rounded corners.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Consistent screen padding',
    items: [
      'Every screen except Menu uses the same outer padding, including Orders, Closing, Summary, Kitchen, Quick order, and Order display.',
      'Quick order, Orders, Summary, Kitchen, Delivery, Order display, Closing, Reports, Tips, Settings, and Clock stay untitled. Inventory, Manage, Accounts, HR, and Integrations still show a small page title.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Stable navigation shell and page titles',
    items: [
      'Section screens share the same outer padding and show a small title for the current page.',
      'The mini rail and section flyout stay in place when you move between screens. The flyout fills the window height, and Lock and Logout sit in the center of the rail.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Mini rail navigation and route access',
    items: [
      'The sidebar is a compact icon rail. Delivery, Inventory, Manage, Accounts, HR, and Integrations open a flyout of child pages. Inventory, Manage, and HR include search.',
      'Those child pages have their own URLs, so refresh, Back, and shared links reopen the same screen.',
      'Opening a protected URL, including a pasted address, asks for the same manager PIN as in-app navigation when the current user lacks access. A locked session returns to login.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Payment gateways in Integrations',
    items: [
      'Remote payment gateways such as M-Pesa, Telebirr, Stripe, and Nano are configured under Integrations. Existing gateway mode and credentials are kept.',
      'Payment types still list Cash, Card, Points, and Remote tenders. A Remote type now picks an enabled gateway instead of storing keys on the payment type.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Formatted WhatsApp alerts',
    items: [
      'Automation-rule WhatsApp messages keep the same headings, lists, tables, and emphasis as email, using WhatsApp formatting.',
      'Event automation rules send the event summary automatically, so Action and Message stay hidden and a custom message is not required.',
      'Event automation rules no longer show Run now. They deliver when the matching event happens.',
      'Order void and refund alerts include the dish name from the voided order items.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'POSR WhatsApp Web',
    items: [
      'WhatsApp settings include POSR WhatsApp Web. Pair a restaurant WhatsApp account from Integrations with a QR code, then send automation-rule messages through the local sidecar.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'POSR SMS Gateway',
    items: [
      'SMS settings include POSR SMS Gateway. Enter the phone LAN URL and API key from the Android app. HTTP on the local network is supported.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'Automation rules for every business event',
    items: [
      'Automation rules can trigger on sales, payments, customers, day close, inventory, payroll, journals, clock in and out, and new employees, as well as voids, refunds, and discounts.',
      'Event messages include the related order, items, amounts, actor, and reason instead of only a record id.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'Email, SMS, and WhatsApp channel plugins',
    items: [
      'Integrations lists Email, SMS, and WhatsApp. Each channel picks a provider: SMTP, Gmail, or Outlook for email; Twilio, Vonage, MessageBird, or Custom for SMS; Twilio, Meta WhatsApp Cloud API, or Custom for WhatsApp.',
      'Existing SMTP and Twilio settings migrate into the matching channel. Custom SMS and WhatsApp providers use an HTTPS URL. Private and local targets are rejected.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'Notification timestamps',
    items: [
      'Inbox notifications show when they were created. Master event banners show the same timestamp.',
      'Inbox mark-read and archive actions use icons. Hover shows the action name.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'Kashif tool runs, write confirm, and SMS',
    items: [
      'The inbox unread badge uses a count query. The list loads when the inbox is open. Unused Security Alerts polling screens were removed; Acknowledge stays in the inbox.',
      'Scheduled and Run now custom prompts use a Kashif tool loop on the API, gated by the rule author’s permissions. Check prompt still runs in the browser before save.',
      'Propose write rules store a Kashif proposal in the inbox. Confirm applies the same commit path as chat writes. Cancel discards the proposal. Nothing is written until Confirm.',
      'Integrations includes Twilio SMS and Twilio WhatsApp plugins. Automation rules can send SMS or WhatsApp. Missing numbers are skipped and logged. Save is blocked until the matching provider is configured.',
    ],
  },
  {
    date: '2026-12-22',
    title: 'Archive inbox notifications',
    items: [
      'Inbox notifications can be archived one at a time, or all read items at once. Archived rows leave the inbox and unread badge. Security alerts can be archived for the current user; Acknowledge still closes the alert for everyone.',
    ],
  },
  {
    date: '2026-12-20',
    title: 'Inbox, email, and Kashif automation rules',
    items: [
      'Users can store email, phone, and WhatsApp. The toolbar bell opens a right-side inbox for in-app notifications, including security alerts that previously lived on Admin. Inbox group buttons filter All, Security, Rules, and other notification types.',
      'Integrations includes an SMTP Email plugin to save mail settings and send a test message. Admin → Automation rules can save scheduled snapshots, messages, or a custom Kashif prompt. Rules can also fire on order void, refund, or discount. Rule recipients are stored as user and role ids. Deleting a rule removes it permanently.',
      'A custom prompt is checked with a read-only Kashif dry-run and preview before the rule can be saved. Confirm from Kashif uses the same check. Editing other fields on an unchanged saved prompt skips another check. An always-on worker delivers enabled rules to the inbox and email. Run now remains a manual override. Unattended prompts use prefetched sales and event facts.',
      'Inbox notifications render markdown, including lists and tables. Automation emails send the same report as HTML so Gmail can show headings, lists, and tables, with the original text kept as a fallback.',
    ],
  },
  {
    date: '2026-12-19',
    title: 'Security hardening for payments and APIs',
    items: [
      'Payment checkout pages escape gateway and token values before rendering HTML.',
      'Gateway, API, payments, printing, and tracking services now apply HTTP rate limits, refuse fiscal upstream redirects, and treat duplicated OAuth query parameters as invalid.',
    ],
  },
  {
    date: '2026-12-19',
    title: 'New orders keep dish names without Reload cache',
    items: [
      'Creating an order no longer strips catalog links in the local store, so dishes stay visible on Orders without pressing Reload cache.',
    ],
  },
  {
    date: '2026-12-18',
    title: 'Refresh catalog on all terminals',
    items: [
      'Settings → Cache has Refresh catalog on all terminals: other connected tills are told a catalog update is available and can Update now or Later.',
      'Tills that choose Later keep a catalog-update indicator in the status bar until they refresh. Open checks stay on the terminal.',
    ],
  },
  {
    date: '2026-12-18',
    title: 'Deleted catalog items still appear in reports',
    items: [
      'Deleting users, dishes, categories, menus, modifiers, order/payment types, taxes, floors, tables, discounts, coupons, kitchens, or shifts always deactivates them (soft delete) so historical reports can still resolve names.',
      'Report filters and report APIs include soft-deleted dishes, categories, inventory items, staff, and related catalog rows — settings and POS pickers still hide them.',
    ],
  },
  {
    date: '2026-12-18',
    title: 'Delivery orders appear immediately again',
    items: [
      'Orders created from the delivery app show on the web POS delivery board and auto-popup right away again — Surreal LIVE projects the ticket into the local PosStore instead of waiting on deferred sync or Reload cache.',
      'Accepting a delivery order no longer crashes with RangeError: invalid date when the ticket still carries Surreal DateTime values from the live ingest.',
      'Select rider lists staff with the riders permission again (was still filtering the legacy "Riders" label without FETCH user_role).',
      'Delivery tickets are exempt from “show only own open orders” — any user can accept, attach a rider, dispatch, or take payment.',
      'Delivery board no longer loops/flickers: live subscription no longer re-binds every render, list refresh is fingerprinted, and remote ingest is debounced.',
    ],
  },
  {
    date: '2026-12-16',
    title: 'Sale vs Consumption inventory intelligence',
    items: [
      'Sale vs Consumption is redesigned into Management, Storekeeper, and Costing & Audit tabs with financial KPIs, stock-flow visualization, insight charts, and a clearer stock-movement table.',
      'Reports now show opening/closing inventory values, food cost %, and costing status (complete / provisional / incomplete) so missing recipes or costs never look like 100% profit.',
      'Expandable item rows include purchase/issue/waste history, recipe consumption, and cost reconciliation; AI get_sale_vs_consumption returns the same management metrics.',
    ],
  },
  {
    date: '2026-12-16',
    title: 'Floor layout AI, shapes, and table images',
    items: [
      'AI Import / chat can create and update table layout fields (x, y, width, height, shape) plus capacity and allow_multiple_orders — use list_tables / get_table_detail then propose_create/update_tables, or AI Import from the floor layout editor.',
      'Table shapes expand beyond square / rounded / circle: pill, oval, diamond, and hexagon (legacy rounded-none / rounded-xl / rounded-full still work).',
      'Tables can use a cover-fit background image (PNG/JPEG/GIF/WebP) in addition to a solid color.',
    ],
  },
  {
    date: '2026-12-13',
    title: 'Gateway clock check',
    items: [
      'License/sales clock-rollback lock uses the local clock only (no CRM/HTTP Date comparison), with a 30-minute skew tolerance — avoids false locks from internet time skew while still blocking real rollbacks.',
    ],
  },
  {
    date: '2026-12-12',
    title: 'Sale vs Consumption stock flow',
    items: [
      'Sale vs Consumption is now a full stock-flow report: Opening → Purchased → Issued → Consumed (recipe) → Waste/Other → Expected vs Actual Closing, with usage and stock variances. Items and dishes are sorted by consumed quantity.',
      'Dual costing shows same-period purchase unit cost alongside catalog average cost, plus recipe-allocated sales and margins under both cost bases.',
      'Filter by inventory location and items; expand a row for driving dishes and period purchase/issue movements; missing-recipe alert for Paid dishes without recipes; CSV export.',
      'AI Assistant and AI Report get_sale_vs_consumption now return the same stock-flow + dual-cost metrics (optional location/item filters).',
    ],
  },
  {
    date: '2026-12-12',
    title: 'Orders and floor display settings',
    items: [
      'Settings → Show only own open orders (global): when enabled, staff can only list, open, edit, and pay their own In Progress checks (Orders, floor, menu Pay Now, delivery payment, split/merge/void). Closed/history for the selected day stays unchanged. Enforced in PosStore cashier mutations as well as the UI. Independent of offline terminal ownership locks. Applies on all terminals.',
      'Settings → Show floor table amount (global): turn off to hide bill amounts on occupied floor tables while keeping countdown, server name, and order count. Default stays on. Applies on all terminals.',
      'Customer display idle advertisements load again on the pairing URL: gateway media settings/document unwrap is fixed, and a logged-in POS window can fall back to Surreal if the public playlist is empty.',
      'Customer display pairing no longer 404s for hyphenated terminal ids — records use RecordId(table, key) and the gateway also matches terminal_id (legacy rows that collapsed to customer_display:terminal still work).',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Faster payment complete',
    items: [
      'Completing payment no longer waits on a full terminal sync when fiscal does not block settlement (including when no fiscal integration is enabled).',
      'Final bills still print from the local settled order (items, payments, tax, tip); Surreal drain remains only for blocking fiscal authority invoices and for background fiscal after Paid.',
      'Session security is now a global setting (all users/terminals), keeps working when Surreal briefly fails, and the enabled switch saves true/false correctly.',
      'Auto clock-out finds the open time entry with a proper user: record id (same as Clock) and its toggles save true/false correctly.',
      'Auto clock-out no longer logs you out immediately on login when the shift/defined time already passed hours ago; it only catches the end within a short window. Session security ignores legacy per-user rows and only enables on strict true.',
      'Closing cycle no longer nags “complete closing” in the gap after a cycle that is already closed; completed closings match on a tolerant date_from window, and within-cycle checks use the same config source.',
      'Closing cycle Settings saves apply immediately (Surreal preferred over stale PosStore catalog; Dexie mirrored on save) so a same-day end like 20:21 actually blocks orders after that time.',
    ],
  },
  {
    date: '2026-12-07',
    title: 'Longer POS sessions',
    items: [
      'POS session JWT lifetime defaults to 7 days (GATEWAY_JWT_TTL).',
      'Active tills can extend the session without re-login via POST /auth/refresh (slides JWT + database token; old session id is revoked).',
    ],
  },
  {
    date: '2026-12-06',
    title: 'Unified list search',
    items: [
      'Manage, Accounts, HR, and Inventory list screens use one search box that matches across relevant fields — no column picker.',
      'Search uses the same style as Dishes: case-insensitive contains across name, codes, related labels, and other text fields for that list.',
    ],
  },
  {
    date: '2026-12-05',
    title: 'Nano (XNO) receive-only payments',
    items: [
      'New remote payment gateway: Nano / XNO. Merchants set a nano_ receive address, an HTTPS node RPC URL, and an optional XNO price in POS currency.',
      'POS shows a nano: QR for an exact raw amount (unique per intent) and polls the payment server, which confirms by reading the configured node — no private key, no send, no webhook.',
      'Remote payment settle is deduped by intent id so poll + Verify cannot add the same payment twice.',
    ],
  },
  {
    date: '2026-12-05',
    title: 'QR ordering: all payment types, coupons, customers',
    items: [
      'Manage → QR Ordering can enable any payment types (Cash, Card, Points, and all remote gateways), not only Stripe/PayPal — multi-select which ones guests see.',
      'Guest checkout applies payment-type tax and automatic discounts tied to the selected tender, supports coupon codes, and links the guest name to a customer on the order.',
      'Local Cash/Card complete without an online charge; remote methods (Stripe, PayPal, M-Pesa, Telebirr, Razorpay, JazzCash, …) use their payment flow.',
    ],
  },
  {
    date: '2026-12-03',
    title: 'Catalog refresh, floor editor, QR table names',
    items: [
      'Refresh catalog no longer collapses floors/tables (and other record ids) when the gateway encodes snapshot pages for floor background images — Surreal RecordId values stay as floor:id strings instead of empty objects.',
      'Admin floor layout edit mode hides soft-deleted tables.',
      'QR Ordering settings (and the guest QR header) show the same table label as the floor plan — name and number together, e.g. Patio12.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'M-Pesa callback security',
    items: [
      'M-Pesa and Telebirr order webhooks require an HMAC path token so guessing an order id alone cannot forge a paid callback.',
      'STK CallBackURL uses PAYMENT_CALLBACK_BASE_URL (or VITE_PAYMENT_CALLBACK_SERVER_URL), not the local payment API URL; localhost callbacks are rejected unless explicitly allowed.',
      'Local create-intent can stay on localhost while Safaricom posts to a hosted callback host that the SPA polls.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Floor background images',
    items: [
      'Floors can use a tiled background image in addition to background color — upload PNG/JPEG/GIF/WebP in Admin → Floors.',
      'The image tiles at 100px and 40% opacity across the floor plan on the POS floor view and in the layout editor.',
      'POS menu floor view loads the image from catalog (with Surreal fallback); saving a floor refreshes the local catalog so the tile shows without Refresh catalog.',
    ],
  },
  {
    date: '2026-11-28',
    title: 'Product license checker',
    items: [
      'Gateway verifies Ed25519-signed POSR CRM licenses, stores the activation offline, and heartbeats for revoke/suspend/renew updates.',
      'When a license expires past grace (or is revoked/suspended), protected POS routes show a hard lock screen; grace period shows a warning banner.',
      'Activate at /license with the CRM license key and secret. Set LICENSE_API_BASE_URL on the gateway to enable enforcement.',
      'Durable clock watermark blocks POS when the system clock is rolled back (license bypass or weak CMOS battery), so sales cannot be posted on past dates.',
      'License status re-checks CRM about once a minute so suspend/revoke/renew apply without waiting for the long heartbeat; Settings shows a license card when enforcement is on.',
    ],
  },
  {
    date: '2026-11-15',
    title: 'KRA item overrides stay in Integrations',
    items: [
      'Kenya eTIMS per-dish class code and tax type are edited under Integrations → Configuration (Item fiscal overrides), not on the dish form.',
      'Overrides are stored on integration entity mappings so catalog settings stay provider-agnostic.',
    ],
  },
  {
    date: '2026-11-15',
    title: 'Dishes search and barcode errors',
    items: [
      'Saving a dish with a barcode already in use shows an error toast instead of crashing the Dishes screen.',
      'Dishes search matches name, number, barcode (including extra barcodes), and category.',
    ],
  },
  {
    date: '2026-11-15',
    title: 'Quick Order scan autocomplete',
    items: [
      'Quick Order scan field suggests dishes while you type by name, number (PLU), or barcode — arrow keys / Enter / click to add; barcode wedges and CODE*qty still work the same.',
    ],
  },
  {
    date: '2026-11-15',
    title: 'Skip final receipt on toolbar',
    items: [
      'Skip final receipt moved from the payment screen to the bottom app toolbar so cashiers can set it before opening payment. The terminal still remembers the preference.',
      'Quick Order Complete uses the same settle path as full payment: fiscal checks, sale/invoice/payment integration events, and skip/final-receipt (cash still opens the drawer when skip is on). Kitchen fire prints are skipped by default.',
    ],
  },
  {
    date: '2026-11-15',
    title: 'Quick Order minimal checkout',
    items: [
      'Quick Order cart footer: pick a payment type (first selected by default), edit amount, and tap Complete to settle without opening the full payment modal. Payment-type tax applies the same way as receiving.',
      'Full payment still opens the existing payment screen for split tenders, coupons, tips, and remote gateways.',
      'Quick Order cart lines are no longer selectable; drag-scrolling the cart works from the item row itself, not only the action buttons.',
    ],
  },
  {
    date: '2026-11-14',
    title: 'AI shows table name and number',
    items: [
      'AI Assistant and AI Report now show floor tables as name+number (e.g. T5), matching the POS — not the name alone.',
    ],
  },
  {
    date: '2026-11-13',
    title: 'FOH upload stops re-backfill loops',
    items: [
      'Post-backfill watermarks use each table’s own changefeed tip (not another table’s high-water). A cursor ahead of its tip snaps down instead of clearing and re-uploading every row HQ already has.',
      'Silent-gap detection no longer compares a table to another table’s high-water (that kept re-backfilling order_item_kitchen and starving order). Gaps are confirmed on that table’s own recent feed only.',
      'When versionstamp SINCE is empty but the tip still has a few newer mutations, Sync applies a datetime catch-up instead of clearing the cursor and SELECT re-backfilling (full re-backfill only if the cursor has been idle over 24 hours).',
    ],
  },
  {
    date: '2026-11-12',
    title: 'Inventory line totals use stock units',
    items: [
      'Purchase, purchase order, issue, purchase return, issue return, waste, and adjustment lines show per-row totals with price/cost per stock unit; entered units (e.g. grams vs KG) convert before multiplying.',
    ],
  },
  {
    date: '2026-11-11',
    title: 'Issue line price choices',
    items: [
      'Inventory issues show a unit price field with one-tap choices for item price, last purchase price, and average price instead of silently assuming catalog cost.',
      'Issue price is always per the item stock unit (e.g. /KG); line totals convert entered units like grams before multiplying so 500g at 700/KG is 350, not 350000.',
    ],
  },
  {
    date: '2026-11-11',
    title: 'FOH upload recovers stuck changefeed cursors',
    items: [
      'When SHOW CHANGES since the upload cursor returns empty but the live feed tip (walked from a recent datetime) has newer mutations, Sync re-backfills. Covers lead-table stalls, not only 14-day retention holes.',
    ],
  },
  {
    date: '2026-11-11',
    title: 'Dish comment quick tags',
    items: [
      'Settings can store reusable dish-comment phrases as tags; they appear as one-tap chips on the cart comment keyboard.',
      'The AI assistant resolves today/yesterday and other relative phrases with the restaurant closing-cycle window (same bounds as Summary), so it no longer pulls midnight–midnight data when a cycle is enabled.',
      'Payment service charges now use the same percent/fixed toggle, quick amounts, and keypad as tips — keypad no longer forces a fixed amount.',
      'Summary keeps the loading spinner when you change the day until the new report has finished rendering, so prior-day totals never linger under the new date.',
      'Fiscal (PRA/FBR) pre-settle now force-syncs pending Dexie order items to Surreal and hydrates lines from order_item before posting, so addons are not omitted from the authority invoice.',
      'Fiscal settle, offline queue retry, and manual retry skip re-POST when integration_order_fiscal already has a completed invoice/QR for that order and provider.',
      'Daily Summary voids now come from order_void for the business day (same source as the Voids report), so fully cancelled checks appear there too.',
      'Order Fiscal report can filter by tax percent and payment type, with tax-wise and payment-type overviews plus matching columns in the detail table.',
    ],
  },
  {
    date: '2026-11-10',
    title: 'Assistant in the app toolbar',
    items: [
      'The AI assistant opens from the bottom toolbar between the unit converter and sync indicator (floating button remains only when the toolbar is hidden).',
      'Server Sales print now totals guests, checks, and sales from the same closing-cycle order window as Summary — no clock-in/out attendance filter.',
    ],
  },
  {
    date: '2026-11-09',
    title: 'Catalog Sync now removes HQ deletes',
    items: [
      'Settings → Sync now keeps the catalog down-cursor and replays the master 14-day changefeed after the SELECT backfill, so dishes and other catalog rows hard-deleted at HQ are removed from the branch database. If the cursor is older than retention, Sync now reconciles local ids against the master page set instead. Reload cache afterward so the terminal PosStore drops the ghosts.',
    ],
  },
  {
    date: '2026-11-09',
    title: 'Absolute invoice and auto_id from gateway',
    items: [
      'New checks no longer show a random 6-character placeholder — the UI waits for the gateway invoice number when online, or shows a pending dash offline until sync.',
      'auto_id is minted by the gateway on order create (shared sequence across tills), so local reserved-block jumps are gone.',
    ],
  },
  {
    date: '2026-11-08',
    title: 'Payment: card amounts follow total changes',
    items: [
      'After discount, tip, service, delivery, or extras change the check total, local card (exact) draft payments auto-adjust — last card first when there are several — so the screen no longer shows false change due.',
      'Cash tenders stay sticky for over-tender; gateway-captured remote payments are not rewritten. Change is shown only for cash over-tender.',
    ],
  },
  {
    date: '2026-11-06',
    title: 'Receipts: item totals, extras, and accumulate lines',
    items: [
      'Temp/final/KOT line totals now multiply modifier prices by dish quantity (matching the cart).',
      'Extras with a zero amount are omitted from printed bills.',
      'Admin → Prints has “Accumulate same items” to merge identical dish+modifier lines into one qty on that receipt type (default: separate).',
    ],
  },
  {
    date: '2026-11-06',
    title: 'Customer display idle advertisements',
    items: [
      'Idle ads on the customer display load through the pairing URL (gateway) so the playlist shows when the check is empty — including second browsers without a Surreal login.',
      'Fixed the “Show advertisements when idle” switch so it saves true/false correctly.',
    ],
  },
  {
    date: '2026-11-06',
    title: 'Order customer: remove and edit',
    items: [
      'Customer modal can remove the attached customer from the open check, and edit existing customers (save updates the customer record; attach still binds them to the order).',
    ],
  },
  {
    date: '2026-11-06',
    title: 'Menu stays table-based; Quick Order is the counter path',
    items: [
      'Removed the “Hide table selection” settings toggle — the main Menu always uses floors/tables. Counter / barcode ordering is Quick Order (and POS mode retail).',
      'Customer display opens from the bottom app toolbar instead of the crowded menu header row.',
      'When a table has attached order types, the menu keeps showing those types (and selects the first if none is selected) instead of flashing back to the full catalog after sync.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Closing print: denominations for every terminal',
    items: [
      'Closing slip print lists cash denominations (or entered total) for each recorded terminal, plus expenses, payment Manual/System/Diff, and shift summary — matching the cash closing summary layout.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Customer display idle ads and clear after payment',
    items: [
      'Closing or settling Pay Now clears the customer display (thank-you briefly after pay) instead of leaving the previous check stuck on screen.',
      'Settings → Customer display (permission-gated) can enable an idle image/video playlist for advertisement when no order is shown.',
      'Opening the customer display copies a pairing URL (?terminal=&pair=) that another browser can open without logging in — it polls the gateway instead of connecting to Surreal.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Customer display: modifiers, prices, and Tauri sync',
    items: [
      'Customer display shows each line in a borderless Item / Qty / Price / Total table, including indented modifiers under dishes.',
      'Opening the display pairs with this terminal via ?terminal=; Surreal keeps a logged-in browser window in sync with the Tauri POS cart (same-browser BroadcastChannel still works).',
      'When a check is open (or Pay Now is open), the display also shows tax, discounts, coupons, service charges, extras, and tip so the grand total matches the cart footer.',
    ],
  },
  {
    date: '2026-11-05',
    title: '72 mm paper width',
    items: [
      'Print settings and printer overrides can select 72 mm paper (512-dot raster width) in addition to 58 mm and 80 mm.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Minimal Summary print and compact ops rows',
    items: [
      'Summary operational controls show covers and average cover on one line, and orders/checks with average check on one line (screen and print).',
      'Print minimal summary prints a shorter slip: sales revenue, surcharges and taxes with tax breakdown, settlement and cashier, operational controls, and payment types.',
      'Product Mix Report prints the same category → dish → modifier layout as the daily summary product mix section, with bold category names.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Closing-cycle Summary, Orders, and reports',
    items: [
      'When the closing cycle is enabled, Summary, Orders, Closing, cash closing report, and report date filters (including Today/Yesterday presets) use the cycle window (e.g. 06:00–05:59) instead of midnight–midnight.',
      'Payment tenders refresh their payable when discounts, tips, service charges, or extras change after tender, so Summary amount collected stays accurate; payment-type shares use grand total due (including tips).',
      'Daily Summary (and its print) adds sale by order type and order taker, plus counts for payment types, taxes, discounts, tips, and extras.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Customer details before receipt footer',
    items: [
      'Temp and final bills print customer name, phone, and address after payments/change/notes, immediately before the custom footer sections.',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Show table name on receipts',
    items: [
      'Print settings can show or hide the table name on bills and kitchen tickets (on by default), alongside order type and customer.',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Dish photos after HQ Sync now',
    items: [
      'Catalog Sync now downloads dish photo documents with dishes, refreshes the local photo cache when sync finishes, and decodes Surreal/Uint8Array blobs so menu tiles show pictures instead of the placeholder.',
      'Refresh catalog also reloads dish photos (no full Reload cache required for pictures).',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Quick Order, receipts, and Summary polish',
    items: [
      'HQ Sync now removes dish modifier groups that were deleted at headquarters so store menus stay in sync.',
      'Quick Order hides dishes that only belong to categories turned off for the menu, matching the main menu, and the category strip slides like the main menu again.',
      'The quantity keypad replaces the default 1 on the first digit, and clicking outside the quantity dialog cancels without adding the item.',
      'Print settings can show or hide order type and customer on receipts (on by default).',
      'Summary uses the closing-cycle time window for the selected business day, and server sales only counts completed clock-in/out shifts and orders taken during those shifts.',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Assistant knows who you are',
    items: [
      'The floating assistant receives your name, role, shift, clock status, and linked HR employee (department, position, manager) — never login or passwords — so answers can be personalized.',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Terminals stay cooler while idle',
    items: [
      'An open table still holds its lock, and a terminal that crashes still gives the table up on its own (within a few minutes). Heartbeats stay on the device and sync about once a minute instead of driving a full sync every 10 seconds.',
      'Kitchen tickets that run long keep their warning colors without the card scaling continuously.',
    ],
  },
  {
    date: '2026-11-04',
    title: 'Assistant on-demand table changefeed',
    items: [
      'Ask the assistant explicitly for a table changefeed / mutation history to pull Surreal SHOW CHANGES for allowlisted FOH and Manage tables (orders, voids, menu_item/dishes, categories, modifiers, etc.).',
      'Gated by Roles → Reports → Table Changefeed (`reports.changefeed`); the parent Reports group or AI Report also grants access.',
      'Normal sales and inventory reports stay dormant — changefeed is not loaded unless you ask for it (about 14 days retention after the feed is enabled).',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Order voids upload to HQ again',
    items: [
      'Branch sync recovers when a quiet FOH table’s changefeed cursor ages past Surreal retention (Surreal returns an empty SHOW CHANGES batch instead of an error). Order voids, refunds, and similar tables re-backfill and resume uploading to HQ.',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Receipt text wraps instead of cutting off',
    items: [
      'Long receipt lines (customer address, dish names, notes, custom header/footer text, and similar) wrap onto the next line instead of being truncated.',
    ],
  },

  {
    date: '2026-11-03',
    title: 'Customer details after totals on receipts',
    items: [
      'Temp and final sale receipts print customer name, phone, and address after the totals block (instead of under the cashier line).',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Product Mix Summary matches Daily Summary',
    items: [
      'Reports → Product Mix Summary now uses the same Category → Dish → Modifier layout and figures as the Product Mix section on Daily Sales Summary (Item / Qty / Total / Share %).',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Assistant Manage linked details',
    items: [
      'Manage list tools now return richer scalars (rates, tax links, printer connection, shift, option ids).',
      'New detail tools expose linked graphs before updates: dishes/modifiers, tables, discounts, coupons, extras, roles (modules), printers, print settings, and tip distribution.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Tip and service charge draft display',
    items: [
      'Tip and service charge panels now show the value you are typing (percent or amount), matching the discount panel.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Auto-print day closing',
    items: [
      'Completing a day closing now prints the closing summary automatically. Use Print Closing afterward if you need another copy.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Customer on temp and final receipts',
    items: [
      'Temp and final receipts now show the attached customer name, phone, and address when the order has a customer.',
      'Attaching a customer after an order is already punched now links that customer on the order immediately (not only in the cart header), including when creating a new customer.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'First-punch kitchen KOT',
    items: [
      'The first kitchen ticket after punching an order now prints selected modifiers and waits briefly for the real order number instead of the temporary local code.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Assistant personas and deep research',
    items: [
      'Choose an assistant personality: Analyst (default), Audit (suspicious/scolding), Brief (short ops answers), or Guide (patient how-tos) — saved per user.',
      'Deep research toggles the stronger analysis profile, fuller prompts, more tool loops, optional model reasoning_effort, and a web_search tool for public/external facts (not live POS numbers).',
      'Personality and deep research live under the header gear icon so they no longer crowd the chat footer; file attach/cleanse/analyze stays on the main assistant UI.',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Assistant analyze PDF and images',
    items: [
      'Attach PDF or images in the AI assistant Analyze mode (alongside CSV/Excel). Pages are sent as vision images so you can ask what is on the document; PDFs are capped to the first few pages.',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Advanced Sales export keeps items under each order',
    items: [
      'When Show menu items is on, Advanced Sales Excel lists each order row then its line items directly below on the same Orders sheet (full order columns plus item qty/price/discount/total).',
    ],
  },
  {
    date: '2026-11-02',
    title: 'Advanced Sales Excel export fixes',
    items: [
      'Advanced Sales Excel export now includes every order (not only the virtualized on-screen rows), with menu items under each order when Show menu items is on.',
      'Order # and Invoice # link to the printable receipt in Advanced Sales and Sales Dashboard (and as Excel hyperlinks in the export).',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Assistant KPI widgets',
    items: [
      'Assistant answers can highlight key numbers as colored KPI cards (via a ```kpi block) instead of burying them only in tables — bad figures use warning/danger tones; detail tables still work for rankings.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Assistant personality',
    items: [
      'The AI assistant replies like a suspicious, blunt fifty-something who asks why you want this or that — and scolds hard whenever sales, waste, discounts, or other figures look bad — while still pulling real data and completing proposals.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Assistant file cleanse or analyze',
    items: [
      'Attach a CSV/Excel in the AI assistant and choose Cleanse for import (corrected CSV download) or Analyze in chat — then ask questions about a capped preview of the file.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Assistant updates prefer record id',
    items: [
      'AI assistant create/update/delete matching prefers the Surreal record id from list_* tools for inventory items, tables, employees, users, master data, and dish links — business keys (code, number, name, login) remain as fallback.',
      'Inventory item codes (and other mutable keys) can be corrected in an update when you pass the row id, without losing the record.',
      'Ambiguous business-key matches now ask for id instead of updating the wrong row.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Backup and restore',
    items: [
      'Settings includes Backup and restore: export or restore app settings (plus this browser’s language, appearance, touch keyboard, and POS mode) as a JSON file.',
      'With the Database backup permission, you can download or import a full Surreal .surql dump (same format as the nightly backups). Rows in the file overwrite matches; rows only on the live database are kept.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Payment print, apply PIN, closing cash',
    items: [
      'Payment has a Skip final receipt switch that this terminal remembers. When on, completing payment does not print the final bill; a cash tender still opens the drawer.',
      'Applying tax, discount, service charge, or tip on the payment screen asks for a manager PIN when the signed-in user does not have that module (opening the panel no longer asks).',
      'Day closing no longer shows cash sales (system), expected in drawer, cash system payment cards, or over/short on screen or on the closing print.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'Assistant table name/number split',
    items: [
      'Creating tables via the assistant no longer doubles labels like F1F1: name is the prefix (F) and number is digits (1); identical full labels are split automatically.',
    ],
  },
  {
    date: '2026-10-31',
    title: 'HQ user catalog download',
    items: [
      'Sync now reliably downloads HQ-published users (and keeps branch_ids scoping in JS). Fragile Surreal WHERE filters on branch_id/branch_ids no longer drop the whole user table.',
      'Creating a user with Branches left on “All branches (shared)” no longer fails — empty selection omits branch_ids (Surreal NONE) instead of writing null.',
    ],
  },
  {
    date: '2026-10-31',
    title: 'Quick Order as its own build module',
    items: [
      'Quick Order is no longer tied to the floor Menu build flag. Use VITE_APP_MODULES_EXCLUDE=quick to omit the /quick screen, sidebar entry, POS mode card, and scale barcode settings while keeping the restaurant menu.',
      'HQ exclude lists that previously dropped menu must also list quick, because excluding menu alone no longer removes Quick Order.',
    ],
  },
  {
    date: '2026-10-31',
    title: 'Printer connectivity test',
    items: [
      'Manage → Printers has a test-print button on each printer. It sends a short slip to that printer so you can confirm the connection.',
      'The printer row keeps the result: Printed when the server finished sending the slip, or the print server error (HTTP status and message) when it did not.',
    ],
  },
  {
    date: '2026-10-30',
    title: 'Menu tree on Dishes',
    items: [
      'Manage → Dishes includes a Menu tree button that opens a full-width SVG map: categories branch into dishes, then modifier groups and modifiers (including nested groups), with zoom, pan, and fit-to-screen.',
    ],
  },
  {
    date: '2026-10-30',
    title: 'Kenya KRA eTIMS fiscalization',
    items: [
      'Integrations includes KRA eTIMS (OSCU cloud or local VSCU): initialize the device, register dishes and inventory items, submit sales at payment close, and print the eTIMS receipt QR.',
      'Paid refunds and voids send KRA credit notes; inventory purchases, returns, waste, and adjustments post stock in/out when items are registered.',
      'Optional KRA item class and tax type live under Integrations Configuration; Order Fiscal report filters include KRA.',
    ],
  },
  {
    date: '2026-10-29',
    title: 'Sale vs Consumption by item',
    items: [
      'Sale vs Consumption now lists each inventory item’s purchased, issued, and recipe-implied consumed qty/cost for the selected dates, with qty and cost variance (issued − consumed).',
    ],
  },
  {
    date: '2026-10-29',
    title: 'Inventory item soft delete',
    items: [
      'Inventory → Items can delete an item: unused items are removed; items only on dish recipes remove those recipe lines then delete; items with stock/documents/production history are deactivated (hidden from pickers) instead.',
    ],
  },
  {
    date: '2026-10-28',
    title: 'Assistant CSV cleanse and chat context',
    items: [
      'Attach a messy CSV/Excel in the AI assistant, pick an import domain (dishes, inventory, HR, accounts, and other AI Import screens), then download a corrected CSV to import on that screen.',
      'Inventory item import no longer includes base quantity (unused after UOM conversion); UOM cleanse still maps synonyms and rejects pack-size numbers as units.',
      'Confirming an assistant create/update preview no longer fails when the model requested several tools at once (missing tool-result messages after tool_calls).',
      'Creating dishes with modifier groups uses dish / modifier-group / dish-link tools instead of AI Import Menu Structure (avoids invalid Row type “modifier_group”).',
      'Dish ingredient (recipe) cleanse/import flags unknown dishes, unresolved ingredients, entered UOMs that cannot convert to the item stock unit (e.g. L vs KG), and warns when recipe food cost exceeds the dish selling price.',
      'Assistant dish updates prefer matching by dish id from list_menu_items (numbers can be duplicated); duplicate numbers require id or a unique name.',
      'The assistant keeps recent conversation as context for follow-ups, without re-running older requests.',
    ],
  },
  {
    date: '2026-10-28',
    title: 'Faster reports for long date ranges',
    items: [
      'Report filters (taxes, discounts, categories, menu items, payments, shifts, locations, and more) are applied in the database instead of after loading every matching order.',
      'Sales Dashboard loads paid KPIs and open delivery orders in separate queries so multi-month ranges no longer pull every order status into the browser.',
      'Product Mix Summary, detailed inventory, kitchen reconciliation, and AI/ops helpers (discounts, cash audit, tips, dine-in analytics) follow the same push-down pattern.',
    ],
  },
  {
    date: '2026-10-27',
    title: 'Update dish costs from inventory prices',
    items: [
      'Settings → Dishes has Update costs from items: with confirmation, unlocked recipe lines take the current inventory item price and each dish cost is recalculated (price-locked lines stay as they are).',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Modifier availability',
    items: [
      'Sale limits and sold-out now count modifier picks as well as top-level dishes (cart, sold map, and settle).',
      'Manage → Dishes: under each modifier group, set Available / Sale limit for an option on this parent dish only (e.g. Large sold out on Chicken Tikka but still available on Margherita). Global dish availability still applies as a ceiling.',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Advanced Sales report: taxes filter and faster long ranges',
    items: [
      'Advanced Sales filter can narrow by specific taxes (in addition to with/without tax), matching both legacy order tax and order tax lines.',
      'The Advanced Sales orders table is virtualized so multi-month ranges stay responsive while scrolling; printing still includes every row.',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Dish recipe export and inventory cost precision',
    items: [
      'Dish ingredient export includes entered UOM and the item’s stock UOM for reference, sorted by dish name.',
      'Recipe line totals and dish cost from recipes use inventory decimal places (VITE_INVENTORY_DECIMAL_PLACES), not POS currency decimals.',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Role updates no longer fail on audit log',
    items: [
      'Saving a user role no longer errors with audit_user_role_update / “record is not a function” — audit events no longer read $auth fields inside SurrealDB 3.x event closures.',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Per-dish ask quantity',
    items: [
      'Manage → Dishes: Ask quantity switch (and CSV column). When on, Menu and Quick Order prompt for qty after scan or tap for that dish only. CODE*N, *N, and scale labels still skip.',
    ],
  },
  {
    date: '2026-10-25',
    title: 'Unique dish barcodes',
    items: [
      'Dish form and CSV import block saving when a primary or extra barcode is already used by another dish (same-dish duplicates are still cleaned automatically).',
    ],
  },
  {
    date: '2026-10-24',
    title: 'Scale / weigh-label barcodes',
    items: [
      'Settings → Scale barcodes: enable EAN-13 weigh labels (butcher/bakery). Default layout 20 + PLU(5) + grams(5) + check; cart qty is kilograms and uses the dish price per kg.',
      'Optional price-embedded mode for scales that encode amount instead of weight. PLU matches dish Number (leading zeros ignored) or barcode.',
      'Quick Order reads scale codes before normal UPC lookup; fractional kg quantities are supported in the cart.',
    ],
  },
  {
    date: '2026-10-24',
    title: 'Retail counter UX',
    items: [
      'Dishes support multiple barcodes (primary + aliases) for case/sleeve/alt UPCs; CSV import accepts an Extra barcodes column.',
      'Quick Order qty after scan: type CODE*6 or *6 (last item) then Enter to add several units in one go.',
      'Open customer display from Quick Order or Menu for a second-monitor cart and large total that updates live as you order and pay.',
    ],
  },
  {
    date: '2026-10-23',
    title: 'Item availability & sale limits',
    items: [
      'Dishes can be marked available/sold out and given an optional sale limit (units sold since you set the limit, minus the cart).',
      'Manage → Availability: bulk update by selection or whole category; dish form also has Available + Sale limit.',
      'Sold-out dishes are always blocked on Menu, Quick Order, and settle. Sale limits (available_qty) are on by default and count units sold since the limit was set (minus cart); Settings can turn limits off.',
    ],
  },
  {
    date: '2026-10-23',
    title: 'Quick Order / retail mode',
    items: [
      'New Quick Order screen (/quick): scan barcodes with a USB wedge, browse items, and pay — built for liquor stores, bakeries, and counter shops.',
      'Settings → POS mode switches this device between Restaurant (floors/tables) and Quick Order; retail login opens Quick Order by default.',
      'Dishes support an optional Barcode field (and CSV import) for scan lookup; PLU/number still works as fallback. Kitchen send is hidden on Quick Order — Pay Now settles tableless checks.',
    ],
  },
  {
    date: '2026-10-23',
    title: 'AI dish recipe lookup',
    items: [
      'Ask AI what ingredients are in a dish (by name or number) to get the recipe lines — quantity, unit, and cost — without looping through unrelated tools.',
      'Ask “show me dishes with their ingredients” to list dishes that have recipes configured, each with its ingredient lines.',
      'Ask which dishes have no ingredients (or compare with vs without recipes) so you can fill missing recipes in Settings → Dishes.',
      'Ask for dish → recipe counts (e.g. “dish name -> number of recipes”) to audit every dish’s recipe line count without ingredient detail.',

    ],
  },
  {
    date: '2026-10-22',
    title: 'Inventory UX polish',
    items: [
      'Document and dish views show entered qty/price together and keep line amounts in stock units, so on-screen totals match.',
      'Unified inventory ledger rows open the related purchase, issue, waste, or transfer document.',
      'Purchase lines show last and catalog prices, auto-select a single supplier/location, and drop base-quantity from the UI.',
      'Kitchen reconciliation shows UOM; inventory summary labels average cost; business date appears when it differs from created date.',
      'Unit converter opens from a button beside the sync status indicator (larger inputs in a modal) and stays usable while another modal is open.',
      'Inventory quantity and cost calculations use four decimal places by default (set VITE_INVENTORY_DECIMAL_PLACES to change).',
      'Inventory screens, document views/prints, and inventory reports display quantities and costs with that same inventory precision (independent of POS currency decimals).',
      'Kitchen reconciliation physical count, waste, staff meal, and complimentary can be entered in a related unit (same family as the item stock UOM), like dish recipes; variance still uses stock units.',
    ],
  },
  {
    date: '2026-10-22',
    title: 'Refresh catalog without full cache reload',
    items: [
      'Settings → Cache has Refresh catalog: re-downloads menu, floors, payments, taxes, and related catalog tables only — open checks, customers, and the order pull stay put (safe at peak time after menu edits).',
      'Reload cache remains the full wipe for broken/stale operational data; use it when you need customers and recent orders rebuilt too.',
      'Fixed menu items flashing then disappearing while Reload cache / snapshot was still running — a stale empty catalog project can no longer wipe dishes, categories, or floors that were already loaded.',
    ],
  },
  {
    date: '2026-10-20',
    title: 'Inventory unit converter',
    items: [
      'Purchases, issues, returns, waste, adjustments, transfers, and recipes can enter quantities in a related unit (for example kg when stock is in grams). Stock and costs stay in the item’s stock unit.',
      'Inventory → Units manages conversion factors in the database (view GAL↔L, edit factors, or add custom global units). Defaults use US customary; changing a factor does not rewrite past stock.',
      'Standard families: weight (MG, G, KG, LB, OZ), volume (ML, L, GAL, QT, PT, FLOZ), and count (PC, DZN). Pack units are not converted.',
      'The item stock unit cannot be changed after ledger movements or recipe lines exist, so existing balances are not relabeled.',
    ],
  },
  {
    date: '2026-10-15',
    title: 'Build-time app module include/exclude',
    items: [
      'VITE_APP_MODULES (allowlist) and VITE_APP_MODULES_EXCLUDE (denylist) filter sidebar items, section tabs, and top-level routes at build time so HQ vs branch bundles ship only the areas you need.',
      'Excluding a top-level module (for example menu or admin) omits that route chunk from the bundle; tab-level ids such as admin.qr_ordering or inventory.kitchen_reconciliation hide only those tabs.',
    ],
  },
  {
    date: '2026-10-15',
    title: 'Reliable user_role catalog download',
    items: [
      'Shared tables such as user_role are no longer filtered by branch_id during Sync now, which could return zero roles and lock branches out after a clean catalog wipe.',
      'migrations/scripts/restore-user-roles.cjs can copy HQ roles onto a branch or emergency-unlock a login when Manage is inaccessible.',
    ],
  },
  {
    date: '2026-10-14',
    title: 'Catalog sync includes user roles',
    items: [
      'Sync now downloads user_role (permission modules) from HQ before users, so branch staff keep the HQ role assignment and module list instead of leftover seed roles.',
    ],
  },
  {
    date: '2026-10-13',
    title: 'Catalog Sync now re-downloads from cloud',
    items: [
      'Sync catalog now always re-runs a full SELECT backfill from master, so a publish after an empty first sync no longer leaves the branch with zero menu rows.',
      'After catalog sync finishes, reload cache in Settings so the POS UI picks up the downloaded catalog.',
    ],
  },
  {
    date: '2026-10-11',
    title: 'Login branding',
    items: [
      'Settings → Branding lets you upload a restaurant logo shown on the login screen under the POSR mark.',
      'The login page is split into a logo panel and the PIN or form sign-in on larger screens.',
    ],
  },
  {
    date: '2026-10-10',
    title: 'Stable HQ branch record ids',
    items: [
      'Registering sync branches with hyphenated client ids (for example branch-02 or CLIENT-001) no longer collapses to the same Surreal record and overwrite prior stores.',
      'Opening Catalog publish repairs any truncated sync_branch ids left from earlier saves.',
    ],
  },
  {
    date: '2026-10-08',
    title: 'Multi-branch HQ reports',
    items: [
      'On a cloud reporting database with multiple registered branches, sales, orders, cash closing, and labor reports offer a Branches filter and Combined or By branch views.',
      'Combined totals sum the selected stores; By branch shows each store then a Total row with rates recomputed from the combined figures. Access follows each user’s branch_ids.',
    ],
  },
  {
    date: '2026-10-08',
    title: 'Purchase AI import improvements',
    items: [
      'Purchase AI Import fills item codes automatically when the line matches an existing inventory item by name.',
      'Supplier and location on purchase AI Import are dropdowns of existing records instead of free-text fields.',
      'Fixed purchase approve/post failing with a Surreal transaction error when ledger location was still typed as store.',
    ],
  },
  {
    date: '2026-10-08',
    title: 'Manual fiscal retry',
    items: [
      'Retry permanently failed integration jobs from Integrations → Queue (including fiscal invoice submissions after network or authority API errors).',
      'Successful offline fiscal sync jobs now save the completed submission so receipts and the fiscal report stay in sync.',
    ],
  },
  {
    date: '2026-11-01',
    title: 'One-day order cache retention',
    items: [
      'Gateway snapshot defaults to open checks plus the last 1 day of settled orders (POS_SNAPSHOT_OPERATIONAL_DURATION=1d).',
      'Tills automatically prune closed Dexie orders older than 1 day on sync — identity and invoice/auto_id pools stay intact, so Reload cache is not required to shrink a bloated IndexedDB.',
    ],
  },
  {
    date: '2026-10-06',
    title: 'Lean on-prem snapshot window',
    items: [
      'Gateway env POS_SNAPSHOT_OPERATIONAL_DURATION and POS_SNAPSHOT_COUPON_REDEMPTION_DURATION control how much settled order history is copied into each till on Reload cache / first sync (defaults 1d / 90d).',
      'On-prem LAN sites can set 12h and 7d for a much smaller Dexie warmup while keeping open checks, outbox push/pull, and multi-till sync.',
    ],
  },
  {
    date: '2026-10-06',
    title: 'Faster cache reload — menu before open checks',
    items: [
      'Reload cache and first sync project floors, menu, payments, and taxes as soon as those tables finish downloading, while open checks continue in the background.',
      'Snapshot no longer walks the entire sync history up to the high watermark, so terminals with large event logs warm up much faster. Opening a table waits until open checks are loaded.',
    ],
  },
  {
    date: '2026-10-03',
    title: 'QR page theme and order-ready alerts',
    items: [
      'The QR ordering page now uses the app fonts and can match any brand color pack (Classic, Ocean, Forest, Cream, Ruby, Sapphire) with light, dark, or system appearance — configured in Manage → QR Ordering.',
      'Guests are alerted on the confirmation screen when the kitchen marks their order ready, with a vibration on supported phones.',
    ],
  },
  {
    date: '2026-10-02',
    title: 'QR table ordering',
    items: [
      'Guests scan a per-table QR code, order from the live menu and pay online (card, PayPal, or a staff-enabled test mode).',
      'Paid orders are sent to the kitchen screen and every terminal automatically.',
      'Manage → QR ordering turns it on per table, lets you print a sheet of QR codes, and can retry a paid order that did not reach the POS.',
      'QR payments stay out of the drawer and appear in their own section on the Closing screen and Cash Closing report.',
    ],
  },
  {
    date: '2026-10-01',
    title: 'Payroll overrides and live alerts',
    items: [
      'Pay profiles can set daily overtime and night-premium overrides per employee, and preview runs can be deleted.',
      'Payroll runs show regular, overtime and premium pay separately, and each snapshot keeps the currency it was calculated in.',
      'A notification banner alerts the Master user to clock in/out, order voids, refunds, large discounts and security alerts in real time.',
    ],
  },
  {
    date: '2026-09-29',
    title: 'Branch-owned catalog and multi-store employees',
    items: [
      'With exactly one branch selected in the Manage toolbar, Add creates items owned by that store (branch_id). Shared items still use sparse overrides; multi-branch selection stays override-only.',
      'HQ users can be limited to one or more registered branches via branch_ids; Sync now only downloads those employees to matching stores (empty = shared everywhere).',
    ],
  },
  {
    date: '2026-09-29',
    title: 'Filtered catalog Sync now',
    items: [
      'When HQ publishes a catalog release with selected tables, Sync now on each store downloads only those tables (intersected with the catalog allowlist). Empty selection still means full catalog.',
      'Catch-up unions tables from newer global and branch tip releases so a store behind multiple publishes still pulls what it needs.',
    ],
  },
  {
    date: '2026-09-28',
    title: 'HQ branch edit context',
    items: [
      'When Catalog publish is enabled, Manage shows Editing for in the bottom toolbar (Base catalog or one/many branches). Branch mode saves price and other allowlisted fields as the same sparse override for every selected store; names and relations stay on the shared base.',
      'Add new is locked while branches are selected — clear the toolbar selector to create shared items. Bulk edit stays on the base catalog; use Sync now on each store to merge branch patches.',
    ],
  },
  {
    date: '2026-09-28',
    title: 'Branch catalog overrides',
    items: [
      'Headquarters can set per-branch dish fields (price, cost, number, …) without cloning modifiers or recipes; Sync now merges those patches onto the shared base catalog.',
      'Empty override fields inherit the base; clearing all fields removes the branch patch.',
    ],
  },
  {
    date: '2026-09-27',
    title: 'HQ catalog publish',
    items: [
      'Headquarters can open Admin → Catalog publish (when enabled) to register branches and bump catalog release versions globally or per store.',
      'Stores then see an update available on Sync now; publishing does not push menu rows by itself.',
    ],
  },
  {
    date: '2026-09-27',
    title: 'Faster Reload cache for busy floors',
    items: [
      'Reload cache now hydrates open checks plus the last 1 day of orders (was 3 days), so busy restaurants with hundreds of checks per day rebuild the terminal cache much faster. Older history still lives in reports.',
    ],
  },
  {
    date: '2026-09-26',
    title: 'Cloud catalog download for linked branches',
    items: [
      'Stores in full distribution mode can download menu and other front-of-house catalog data from the cloud without uploading it back (sales upload stays separate).',
      'Settings shows Catalog sync with published vs applied version and a Sync now action when the sync service URL is configured — catalog download runs only when you trigger Sync now, not continuously.',
    ],
  },
  {
    date: '2026-09-26',
    title: 'Restaurant drawer close',
    items: [
      'Day closing is a cash-only drawer: expected cash, drop to the safe, over/short with a required reason, and cash left for the next shift.',
      'Card and other tenders stay out of the float and get a batch check against the system total.',
      'Open checks are listed before Complete, and a shift recap shows discounts, tax, service charge, tips, voids, and refunds.',
      'The drawer summary is visible while counting, and Complete records who closed.',
    ],
  },
  {
    date: '2026-09-24',
    title: 'Durable local-to-cloud sync',
    items: [
      'Branch sales data (including fiscal submission rows) uploads to the cloud master via SurrealDB changefeeds with a first-run backfill, so failed or offline uploads retry instead of being dropped.',
      'Each uploaded row is stamped with the branch id so multiple stores can share one reporting database.',
    ],
  },
  {
    date: '2026-09-23',
    title: 'AI Assistant user guides',
    items: [
      'The floating AI assistant can look up end-user guide chapters (how-to steps) in your language when you ask how to use a screen or feature.',
      'Guide answers follow the documented UI steps instead of inventing menus; live sales and inventory numbers still use data tools.',
    ],
  },
  {
    date: '2026-09-22',
    title: 'Last admin guard and per-shift closings',
    items: [
      'You cannot demote or delete the last Master-role user, or delete the only full-access role, so admin/settings cannot be locked out.',
      'Cash closings are saved per shift for the same business day, so a second shift no longer overwrites the first.',
      'Cash Closing report lists every closing for the day with a shift selector and itemized paid transactions (filtered by shift when set).',
      'Completing any closing still ends order-taking for the whole day — use Save draft for mid-day shift handoffs.',
      'Previous closing balance is read-only and comes from the last completed closing’s outstanding balance.',
      'Cash Closing report filter can pick an optional shift to open only that closing, or leave empty to switch between all closings for the day.',
    ],
  },
  {
    date: '2026-09-21',
    title: 'Print logo size and header wrap',
    items: [
      'Print settings let you set store logo width, height, and common size presets; header/footer images have their own width and height.',
      'Logos and section images stretch to the configured size (default still 150×150 when unset).',
      'Header and footer text sections wrap long paragraphs across multiple receipt lines instead of cutting after one row.',
    ],
  },
  {
    date: '2026-09-21',
    title: 'Schema catch-up for terminal sync',
    items: [
      'Fresh installs and production migrations now include PosStore sync tables, order ownership/version fields, the delivery menu function, and related security/accounting schema that was missing from the latest dump.',
    ],
  },
  {
    date: '2026-09-20',
    title: 'Closing payment totals',
    items: [
      'Day closing payment type totals now use the same applied amounts as Summary (tendered cash minus change), instead of raw tendered amounts.',
    ],
  },
  {
    date: '2026-09-19',
    title: 'Configurable invoice number policies',
    items: [
      'Settings → Invoice numbers lets each restaurant choose how POS invoices are minted (gateway / terminal pool / hybrid), reset (day / month / year / never), scoped (restaurant / branch / terminal), and formatted with tokens such as {prefix}{yyyy}-{seq}.',
      'The default stays Date Reset: shared daily 1, 2, 3… from the gateway, with a temporary local code offline until sync. Formatted labels are snapshotted on the order so changing the policy later does not rewrite old checks.',
      'Terminal, pool, and hybrid presets warn about fiscal gaps and require acknowledgement. Fiscal submit still uses the integer invoice number; authority numbers stay on fiscal submissions.',
    ],
  },
  {
    date: '2026-09-19',
    title: 'Gateway-assigned invoice numbers',
    items: [
      'POS invoice numbers are assigned by the gateway when the order is created on the server, so every till shares one daily sequence (1, 2, 3…) with no reserved-block jumps.',
      'New checks can be taken offline without an invoice number; kitchen and floor keep working. Until sync, the check shows a 6-character local code (e.g. ABC123). The real number replaces it after the gateway assigns it.',
      'Fiscal submit waits until that number exists and uses the same invoice number. Split and merge children also get numbers from the gateway, not from a local 200-block. Auto / receipt ids still use reserved pools.',
    ],
  },
  {
    date: '2026-09-19',
    title: 'Custom brand color',
    items: [
      'Settings → Appearance → Custom lets you pick a primary color; the app builds light and dark surfaces, borders, and accents from it on this device.',
      'Preset packs (Classic, Ocean, Forest, Cream, Ruby, Sapphire) remain available alongside Custom.',
    ],
  },
  {
    date: '2026-09-18',
    title: 'Invoice numbers and menu priority',
    items: [
      'Reload cache no longer discards reserved invoice and receipt number pools, which was a common cause of sudden +100/+200 jumps.',
      'Number refill retries reuse the same reservation id so a timed-out gateway response cannot orphan a whole block; concurrent reserves are serialized on the gateway.',
      'New orders allocate invoice numbers inside the create transaction, and failed split/merge flows release unused numbers back to the pool.',
      'Floor buttons, dishes, categories, order types, and tables on the POS follow priority (then name) again after catalog hydrate.',
      'Invoice numbers restart at 1 each business day (app timezone); receipt numbers follow the same day scope. Auto IDs stay global forever.',
      'Existing same-day invoice pools are kept (not wiped) when they predate day-scoped reservations, and Reload cache always refills numbers even if another tab is syncing.',
    ],
  },
  {
    date: '2026-09-14',
    title: 'Orders card hydrate and ghost checks',
    items: [
      'Opening Orders no longer shows a Surreal “subtraction” error when hydrating order cards — order ids are bound as query parameters instead of pasted into SurrealQL.',
      'Ghost open checks (In Progress without an invoice number) are no longer created from sparse sync data and are pruned from the local cache on reload and sync.',
    ],
  },
  {
    date: '2026-09-13',
    title: 'Sync hang recovery',
    items: [
      'Offline sync no longer hangs forever on a stuck push — requests time out, outbox pushes in small batches, and the toolbar shows the error so you can retry.',
      'Gateway push applies are serialized on one Surreal connection so aborted retries cannot pile up and falsely reject every op after ~20 seconds.',
      'Payment (and other) record ids that start with "-" no longer hang Surreal WebSocket upserts — gateway now binds RecordId with proper ⟨⟩ escaping.',
    ],
  },
  {
    date: '2026-09-12',
    title: 'Text and raster print modes',
    items: [
      'Manage → Print settings now includes print mode (Text ESC/POS or Raster image), paper width (58/80 mm), and raster options per ticket type — including Refund Print.',
      'Raster mode renders the full ticket as a bit-image so layout, logos, and QR codes stay consistent across printer brands.',
      'Manage → Printers can optionally override print mode and paper width per device; empty means inherit the print-type settings.',
      'The print server uses a pluggable engine registry so future modes can be added without changing the dispatch path.',
    ],
  },
  {
    date: '2026-09-12',
    title: 'Installable offline app shell (PWA)',
    items: [
      'The POS can be installed as a Progressive Web App and caches its UI shell so a hard refresh still loads after the network drops.',
      'After a prior successful login and catalog hydrate, cold start offline mounts from the local PosStore instead of waiting on Surreal.',
      'Offline database-token refresh no longer signs you out — FOH keeps working locally until sync comes back.',
    ],
  },
  {
    date: '2026-09-11',
    title: 'Theme hardening and brand color packs',
    items: [
      'Dark mode and brand tokens now cover shell, settings, reports, delivery, inventory, accounts, data-import, and AI assistant chrome.',
      'Settings → Appearance includes brand color packs (Classic, Ocean, Forest, Cream, Ruby, Sapphire) for this device.',
      'Shell, buttons, inputs, Ant Design, React Select, and charts follow the selected brand without a reload.',
    ],
  },
  {
    date: '2026-09-10',
    title: 'Appearance: light, dark, and system theme',
    items: [
      'Settings → Appearance lets you choose Light, Dark, or System for this device.',
      'System follows your OS color scheme and updates when the OS theme changes.',
      'Preference is stored on this browser only (same as language and touch keyboard).',
      'Dark mode now covers app shell, settings, modals, menus, reports chrome, and React Select — fewer leftover white panels.',
    ],
  },
  {
    date: '2026-09-09',
    title: 'Accounts P&L and Cash Flow fixes',
    items: [
      'Cash Flow no longer nets to ~0: only accounts named cash/bank are included (removed the broad 10xx code-prefix heuristic), and the report selects full account records again.',
      'Cash Flow API/AI summary buckets (operating, investing, financing) now accumulate correctly instead of always showing 0.',
      'Profit & Loss and Cash Flow UI reports use posted journal entries only, matching the API reports.',
      'Cash Flow source modules from integrations (pos-core, inventory-core, hr-core) map into the correct operating/investing buckets.',
    ],
  },
  {
    date: '2026-09-07',
    title: 'Every order action works offline',
    items: [
      'Payments, voids, refunds, splits, merges, covers, table moves, table locks, firing to kitchen and KDS stage updates now commit locally first and sync to the master database in the background.',
      'Taxes, discounts, coupons and extras are computed on the terminal and synced as a single replace operation — no more delete-and-recreate loops.',
      'Floor, orders list, order card and the payment screen read from the local store, so they stay responsive during network or database outages.',
      'Invoice and receipt numbers come from reserved ranges; the terminal warns when the offline pool runs out instead of issuing invalid numbers.',
      'Sync banner shows rejected changes per order with Retry / Discard, and retries unreachable-server pushes with backoff.',
      'Rejected sync changes auto-retry after each successful pull (with cooldown); Sync all re-queues every stuck conflict in one click.',
      'Online terminals can edit the same check (ownership lock applies only offline); floor plan reads the local catalog so floors/tables no longer vanish into a Reload cache prompt.',
      'Create order and settle return to the cashier faster — sync and side effects run in the background; settle skips redundant draft/tax flushes.',
      'Settings → Reload cache clears the local Dexie store (online only) and rebuilds from the server — the escape hatch for a stale terminal cache.',
    ],
  },
  {
    date: '2026-09-04',
    title: 'Local-first PosStore (Dexie) + owner-terminal sync',
    items: [
      'FOH order writes always commit to a local Dexie PosStore first (cloud and on-prem share the same path).',
      'Background gateway sync pushes an outbox and pulls master when the network or Surreal returns — no Surreal WASM in the browser.',
      'Owner-terminal lock isolates a check while offline; kitchen stage bumps stay available without stealing ownership.',
      'Sync status banner shows pending/offline state without switching the write path.',
    ],
  },
  {
    date: '2026-09-01',
    title: 'Offline POS write queue',
    items: [
      'When the SurrealDB WebSocket drops, create/update/merge/delete writes are queued in IndexedDB instead of failing.',
      'A top banner shows offline status, pending change count, and retry/sync controls (logged-in sessions only).',
      'Queued writes replay automatically when the connection is restored (after a 2-second stability delay).',
      'The app stays usable after the first successful connection — WiFi/airplane-mode changes are detected via navigator.onLine so clicks are not blocked waiting on a stale WebSocket.',
    ],
  },
  {
    date: '2026-09-01',
    title: 'Security audit log and alerts',
    items: [
      'Login success, failed login, logout, and permission denials are now written to a structured audit_log table.',
      'Anomaly detector script (migrations/scripts/anomaly-detector.cjs) surfaces suspicious patterns as security alerts.',
      'Admin → Security Alerts shows open alerts with acknowledge workflow and a sidebar badge for critical items.',
      'Run anomaly-detector.cjs on a schedule (e.g. cron every 5 minutes) after deploying migrations.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'Security hardening (Phase 3)',
    items: [
      'Payment type settings now save gateway credentials via the encrypted /payments/credentials endpoint instead of writing plaintext to the database.',
      'When editing a remote payment type, credential fields stay empty for security — enter new values only to replace stored credentials.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'Security hardening (Phase 2)',
    items: [
      'Payment gateway credentials (Stripe, M-Pesa, Telebirr, etc.) are now encrypted at rest with AES-256-GCM in gateway_config_encrypted.',
      'New POST/DELETE /payments/credentials/:paymentTypeId endpoints encrypt credentials server-side and clear the legacy plaintext gateway_config field.',
      'Existing plaintext credentials are migrated by encrypt-existing-payment-credentials.cjs — set PAYMENT_CREDENTIAL_ENCRYPTION_KEY (or reuse INTEGRATION_TOKEN_ENCRYPTION_KEY) before deploy.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'Security hardening (Phase 1)',
    items: [
      'Login rate limiting: 5 failed PIN attempts per IP/login triggers a 15-minute lockout (configurable via AUTH_LOGIN_* env vars).',
      'JWT session revocation now persists across gateway restarts (revoked_session table).',
      'PayPal webhooks reject unsigned payloads by default; set PAYPAL_ALLOW_UNSIGNED_WEBHOOKS=true only in dev.',
      'API CORS denies cross-origin requests when API_ALLOWED_ORIGINS is unset (fail-closed).',
      'Fiscal invoice proxy restricted to an SSRF allow-list; OAuth tokens refuse plaintext storage in production without INTEGRATION_TOKEN_ENCRYPTION_KEY.',
      'Sync /stats endpoint can require SYNC_STATS_SECRET; tracking IDs validated to prevent record overwrite.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'Menu structure AI import persist fix',
    items: [
      'AI Import Menu Structure now reliably creates modifier groups, size options, dish links, and nested topping overrides on confirm — not just in the review grid.',
      'Menu structure import always creates new parent dishes for the uploaded menu instead of attaching Size groups to an existing catalog dish with a similar name.',
      'Size and addon options only reuse existing dishes when they are already modifier options (or when you explicitly pick them in review).',
      'Modifier groups append options safely without dropping earlier sizes when confirming a large import.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'AI assistant capability expansion',
    items: [
      'Kitchen routing: get_kitchen_detail shows dish assignments; propose_update_kitchens supports items_add and items_remove.',
      'Dish workflow routing via propose_update_dishes (workflow + stage_overrides).',
      'Inventory write proposals: purchases, issues, waste, adjustments, suppliers, and locations.',
      'HR write proposals: positions, cost centers, leave requests, and attendance corrections.',
      'Accounts write proposals: chart of accounts and journal entries.',
      'Soft-delete proposals for kitchens and dishes (propose_delete_*).',
      'list_suppliers and list_inventory_locations read tools for inventory write prompts.',
    ],
  },
  {
    date: '2026-08-30',
    title: 'Database performance indexes',
    items: [
      'Added hot-path SurrealDB indexes on orders, inventory documents, time entries, journal entries, tracking, and related line-item tables to speed up list screens and reports.',
      'Index builds run concurrently on large tables so POS writes are not blocked during deployment.',
      'Report date filters still use time::format — a follow-up change will switch those to datetime ranges so created_at indexes apply to all sales and inventory reports.',
    ],
  },
  {
    date: '2026-08-29',
    title: 'Receipt logo centering on thermal printers',
    items: [
      'Store logos, header/footer images, and fiscal provider logos bake horizontal centering into the printed bitmap for consistent placement across printer firmware.',
      'Print settings now include a logo horizontal offset (dots) so you can fine-tune alignment per printer — use negative values to shift left, positive to shift right.',
    ],
  },
  {
    date: '2026-08-28',
    title: 'AI assistant help and markdown tables',
    items: [
      'The assistant toolbar now has a ? button with clickable example prompts for sales, tables, discounts, dishes, users, and inventory.',
      'Assistant display name is configurable via VITE_AI_ASSISTANT_NAME (defaults to Kashif).',
      'Markdown tables in assistant answers now render correctly instead of showing raw pipe text.',
      'Write proposal review for wide configs (e.g. discounts) now uses a readable card layout with only filled-in fields instead of squeezing dozens of columns into one row.',
      'Discount write proposals no longer send null max_cap values that could fail SurrealDB schema coercion on confirm.',
      'The floating AI assistant now appears only on back-office screens (Manage, Inventory, Reports, HR, Accounts, Integrations, Tips, and Clock) and is hidden on cashier-facing POS screens.',
      'Discount import and list tools now preserve full Surreal record ids (e.g. category:…) for BXGY targets instead of stripping the table prefix.',
      'Assistant write tools now recognize create/update requests in Turkish and other supported languages, not only English keywords.',
      'Assistant now routes purchase history to posted inventory purchases (get_inventory_documents) instead of purchase orders, with dedicated support for issues, returns, waste, adjustments, and transfers.',
      'Voided inventory purchases now query get_inventory_documents with documentStatus=voided instead of POS order voids (get_voids) or purchase orders.',
      'HR employee lookups (employee#, employee number) now use get_employee_detail / list_employees from HR — not POS list_users.',
      'get_employee_detail now returns the full employee dossier (pay, schedule, attendance, leave, payroll, documents, performance) automatically.',
      'HR read tools added for departments, positions, cost centers, and leave requests.',
      'Assistant answers each message in isolation so a new question no longer repeats results from earlier ones in the chat.',
      'Modifier group option price changes now use propose_update_modifier_groups (group + option + price), not base dish updates.',
    ],
  },
  {
    date: '2026-08-28',
    title: 'Kashif Manage parity',
    items: [
      'The AI assistant can now list Manage configuration data — floors, tables, discounts, users, roles, kitchens, coupons, menus, workflows, printers, and more — using dedicated list_* read tools gated on admin permissions.',
      'Discount write proposals now support BXGY rules, targets, schedules, stacking/tax fields, and automatic discounts scoped to categories or items.',
      'Write tools added for modifier groups, kitchens, extras, smart menu import, coupons, menus, workflows, printers, print settings, users, roles, shifts, and tip distribution.',
      'Manage questions like "tables on Delivery floor" route to list_tables and list_floors instead of reporting-only tools.',
    ],
  },
  {
    date: '2026-08-28',
    title: 'AI assistant CRUD expansion',
    items: [
      'The AI assistant can now propose create/update changes for categories, tables, floors, taxes, order types, payment types, discounts, dish modifiers, dish ingredients, inventory items, scheduled shifts, employees, and departments.',
      'Write tools reuse the same import validation pipeline as AI Import, with permission checks matching each Manage, Inventory, and HR screen.',
      'Inventory and floor write tools require an explicit action verb in the prompt to avoid clashing with read-only inventory questions.',
    ],
  },
  {
    date: '2026-08-28',
    title: 'AI assistant improvements',
    items: [
      'The floating AI assistant now renders markdown tables and lists properly, so sales summaries and order lists are easy to read.',
      'Expand the assistant panel from the header to view wide tables and long answers more comfortably.',
      'The assistant sends only relevant tools per question to reduce token usage and improve response speed.',
      'Write proposal previews are now generic and ready for more Manage entities beyond dishes.',
      'The assistant now uses the same Kashif reporting persona and domain-aware prompts as AI Report, with a lightweight compact mode for everyday questions.',
      'Assistant conversations are saved per user in IndexedDB on this device and survive page reloads until server persistence is added.',
    ],
  },
  {
    date: '2026-08-28',
    title: 'Faster AI Import review for large menus',
    items: [
      'The AI Import review grid now virtualizes rows with TanStack Virtual, so large menu imports stay responsive while you edit cells.',
      'Cell edits update only the changed row instead of re-rendering the entire grid, reducing input lag on big payloads.',
      'Filter buttons let you show all, valid, or invalid rows only, and invalid cells now use a red border instead of blue.',
      'Fixed review grid scroll jitter by using stable row heights and transform-based virtual row positioning.',
    ],
  },
  {
    date: '2026-08-27',
    title: 'Safer Size groups in menu structure AI Import',
    items: [
      'AI Import Menu Structure keeps a distinct Size modifier group per size price matrix (e.g. Size – Classic vs Size – Crust).',
      'Re-importing a second menu with different M/L/F/P prices no longer overwrites an existing Size group; a new unique group name is allocated instead.',
      'OCR is guided with known Size groups and instructed not to model per-dish size prices as nested Size groups.',
    ],
  },
  {
    date: '2026-08-26',
    title: 'Smarter inventory item AI Import',
    items: [
      'Inventory item AI Import now auto-corrects related data when the input is close but not exact (for example "Main store" → "Main"), and shows a review warning so you can confirm or override.',
      'Units of measure are normalized to the standard list (KG, G, L, ML, PC, DZN, PK), including common synonyms like kilogram or pcs.',
      'OCR extraction is guided with known categories, locations, suppliers, and allowed UOMs so the model prefers real catalog values.',
    ],
  },
  {
    date: '2026-08-26',
    title: 'Smart menu AI import for modifiers',
    items: [
      'Dishes → AI Import Menu Structure extracts size price matrices and extras from menu images into dishes, Size groups, dish links, and nested topping price overrides.',
      'Modifier group AI Import now suggests Size / Extra Topping group names and lets you create or pick existing modifier dishes in review.',
      'Dish↔modifier-group AI Import defaults Size-like groups to required (1) and auto-open.',
    ],
  },
  {
    date: '2026-08-25',
    title: 'Faster initial load',
    items: [
      'Non-core screens (Inventory, Settings, Admin, HR, Accounts, Reports, Delivery, Closing, and more) now lazy-load so the first visit downloads a much smaller main bundle.',
      'Purchase document OCR upload was removed; use AI Import on the purchase form instead.',
      'Validation standardized on yup; icons on FontAwesome. Heavy libraries (PDF export, Stripe/PayPal, Swiper) load only when needed.',
    ],
  },
  {
    date: '2026-08-22',
    title: 'Orders defaults and performance',
    items: [
      'Orders screen defaults to In Progress when no status filter is selected.',
      'Orders list loads faster with a date-range filter, a 500-row cap, longer live refresh debounce, and database indexes on order status and created_at.',
      'Orders list loads a light snapshot first, then hydrates card details as orders scroll into view; full order data loads only for pay, print, split, cancel, or refund.',
      'Orders filter data (floors, tables, order types, taxes) comes from the browser cache; taxes are included when reloading cache.',
      'Build-time VITE_TRACKING_ENABLED can disable activity / order tracking posts (on by default).',
      'Build-time VITE_PROTECT_MODULES_SOURCE=server|memory chooses whether protectAction reads modules from the database or the in-memory login user (server by default).',
    ],
  },
  {
    date: '2026-08-19',
    title: 'Auth gateway on by default',
    items: [
      'Login and database traffic go through the auth gateway (port 3142) by default, so Surreal root credentials are not shipped in the browser bundle.',
      'Copy .env.example files for a local-dev JWT secret and Surreal user; change them before any non-localhost deploy. Sidecars require a session JWT.',
    ],
  },
  {
    date: '2026-08-19',
    title: 'Order receipt report',
    items: [
      'Reports → Orders → Order Receipt shows a printable receipt for a single order, with items, totals, and Print / PDF / Image.',
      'In AI Report, invoice numbers and order IDs open that receipt in a new tab; Order Life Cycle also has a View receipt link.',
    ],
  },
  {
    date: '2026-08-18',
    title: 'AI Import for inventory, Manage, and attendance',
    items: [
      'AI Import is available on inventory suppliers, item categories, and locations, so you can create, update, or upsert master data from CSV, Excel, PDF, or images.',
      'Manage lists now include AI Import for floors, modifier groups, taxes, order types, payment types, extras, and kitchens (payment types skip gateway secrets).',
      'HR Attendance can bulk-import clock-in/out records; imported punches stay pending until a manager approves them for payroll.',
    ],
  },
  {
    date: '2026-08-18',
    title: 'Flexible payroll by hours, days, or salary',
    items: [
      'Pay profiles now honor hourly, daily wage, or a flat period amount (monthly, weekly, or contract) in payroll runs, so staff can mix pay types in one restaurant.',
      'Daily and salaried profiles can set expected work days and work weekdays; approved paid leave counts as paid, and unpaid leave prorates or reduces paid days.',
      'Managers can edit preview snapshot lines (days, pay, deductions) with an override note; recalculate keeps those lines unless you reset overrides.',
    ],
  },
  {
    date: '2026-08-18',
    title: 'AI inventory and staff need forecasts',
    items: [
      'Ask AI how much inventory you need this Friday or for the next several days: it compares last same-weekday usage, current stock, holidays, weather, and any local event you mention in the prompt, then suggests purchase quantities (it does not create a purchase order).',
      'Ask how many staff you need for a named day or the coming days to see recommended hours and headcount versus last same weekday and the published schedule.',
    ],
  },
  {
    date: '2026-08-18',
    title: 'Print schedule roster',
    items: [
      'Print a weekly staff roster of scheduled shifts from HR → Scheduling (Assigned shifts or a schedule row) and from Reports → Labor → Schedule roster.',
      'The roster shows employees as rows and Monday–Sunday as columns, with Print, PDF, and Excel from the report toolbar.',
    ],
  },
  {  date: '2026-08-17',
    title: 'AI Import',
    items: [
      'Smart Import is now labeled AI Import, with a two-star sparkles icon on import buttons.',
      'Dish ingredient import accepts dish name or number, and ingredient name or code/number.',
      'Dish ingredient import now includes an optional visible UOM column so recipe quantities are easier to enter without affecting the import result.',
      'AI Import now supports create, update, and upsert modes on all import screens — including document lines, dish ingredients, modifier groups, kitchen reconciliation, and HR scheduled shifts.',
    ],
  },
  {
    date: '2026-08-16',
    title: 'AI order dossier',
    items: [
      'Ask AI for everything about a specific order (by id, number, or invoice) to get dishes, voids, discounts, taxes, payments, kitchen, refunds, merge/split, fiscal submissions, bill prints, tracking, and a timeline in one dossier.',
    ],
  },
  {
    date: '2026-08-15',
    title: 'End-user guides for Login and Settings',
    items: [
      'PDF and screenshot user guides for Login (PIN and form) and Settings are generated under docs/user-guide (regenerate with npm run docs:guide).',
      'Guides include multi-language prose for all app languages and reusable Playwright capture scripts for highlighted field screenshots.',
    ],
  },
  {
    date: '2026-08-15',
    title: 'Smart Import rollout',
    items: [
      'Smart Import is available across master data (categories, tables, dishes, ingredients, modifier groups, inventory items, chart of accounts), inventory document lines, kitchen reconciliation, journal entries, and HR scheduled shifts.',
      'Document imports fill lines on the open form so you can review and save as usual; uploads still support CSV, Excel, PDF, images, and clipboard paste.',
      'Dishes Smart Import (replaces CSV Import) extracts structured rows with AI/OCR when needed and lets you review and edit them before create/update/upsert.',
      'On the upload step, paste with Ctrl+V / Cmd+V to import a file, image, or Excel/Sheets cell range from the clipboard.',
    ],
  },
  {
    date: '2026-08-11',
    title: 'Dish recipe costs and inventory dates',
    items: [
      'Dish recipe lines auto-fill unit cost when selecting an inventory item, show UOM, and display a quantity × unit cost total.',
      'Inventory document created_at uses the app timezone (and wall-clock time when the document date is today), so dates no longer appear one day earlier than posted_at.',
      'Waste and purchase returns pick items from a selected store with current stock; waste can include expired lots when expiry tracking is on.',
      'Unified store inventory history shows document to/from references (invoice, supplier, transfer locations, and more).',
    ],
  },
  {
    date: '2026-08-09',
    title: 'Payment type discounts in one place',
    items: [
      'Bank and card payment promos are configured on discounts (payment types target), not on payment type records.',
      'Selecting a payment type at pay time applies matching automatic discounts through the discount engine.',
    ],
  },
  {
    date: '2026-08-08',
    title: 'Event Logger integration',
    items: [
      'New Event Logger provider logs all integration events to the browser console by default, or to an HTTP API with bearer, API key, basic, or JWT authentication.',
    ],
  },
  {
    date: '2026-08-08',
    title: 'Integration event emission',
    items: [
      'Domain operations now publish integration events (sales, payments, inventory, HR, accounts, and master-data EntityChanged) so future providers and a logger can plug in without rewiring POS screens.',
      'IntegrationManager fans out only to enabled providers that declare an event (or *), isolates handler failures, and emits ApplicationStarted/ApplicationShutdown on bootstrap.',
    ],
  },
  {
    date: '2026-08-08',
    title: 'Integration settings permissions',
    items: [
      'New role modules: Toggle provider, Open configuration, and Save configuration. Enable/disable, opening config, saving settings, and connect/disconnect/sync require those modules (manager PIN when missing).',
    ],
  },
  {
    date: '2026-08-08',
    title: 'All applied discounts on orders and receipts',
    items: [
      'Order cards and bills show every applied discount line, not only the first primary discount.',
    ],
  },
  {
    date: '2026-08-08',
    title: 'Buy X Get Y discount value',
    items: [
      'Buy X Get Y discounts now include a get value field for percent or fixed-amount offers (for example 50% off the second item).',
    ],
  },
  {
    date: '2026-08-07',
    title: 'Fiscal provider logos on receipts',
    items: [
      'Upload a receipt logo in FBR/PRA integration settings; it prints above the fiscal QR on final receipts (stacked lines).',
      'Store logo and header/footer images print as a centered 150×150 box with no stretch; JPEG/PNG decoding is more reliable.',
    ],
  },
  {
    date: '2026-08-06',
    title: 'Menu dish number search',
    items: [
      'Optional dish search on the POS menu (Settings → Items visibility): enable search, choose number-only or name+number, and show or hide dish numbers on tiles.',
      'Full QWERTY keyboard with digit keys sits under the dish grid; results filter live across all menu dishes as you type.',
    ],
  },
  {
    date: '2026-08-06',
    title: 'Copy KOT print with permission',
    items: [
      'Print a KOT copy from the orders screen (in progress and paid orders), routed to each kitchen\'s printers.',
      'Re-print KOT on the kitchen board and copy KOT from orders now require the Print KOT copy permission (manager PIN when missing).',
    ],
  },
  {
    date: '2026-08-06',
    title: 'Kitchen board: grouped addons, denser grid, voice alerts',
    items: [
      'Kitchen tickets for the same order group together; addon fires appear as sections under the original ticket with ADDON labels.',
      'Tickets wrap in a denser multi-column grid instead of one fixed-width column each.',
      'New orders and addons are highlighted and spoken aloud so kitchen staff notice changes without watching the screen constantly.',
    ],
  },
  {
    date: '2026-08-06',
    title: 'Safer order invoice and auto ID allocation',
    items: [
      'Invoice numbers and auto IDs are allocated with an atomic database counter so double-clicks or multiple tabs cannot create two orders with the same numbers.',
      'POS send/pay buttons block re-entry immediately while an order create is already in flight.',
    ],
  },
  {
    date: '2026-08-05',
    title: 'Floor bill amount and cart tax previews',
    items: [
      'Occupied floor tables now show the full bill amount including tax, discounts, service charge, extras, and tips.',
      'Before an order is created, the cart shows a projected total for each configured tax (e.g. Total with GST 8%).',
    ],
  },
  {
    date: '2026-08-04',
    title: 'Sales Summary 2 enhancements',
    items: [
      'Sales Summary 2 now includes a Sale by Employees section with the same metrics as order type and day part breakdowns.',
      'Turn time is calculated as the average minutes between order time (created_at) and completion time (completed_at).',
    ],
  },
  {
    date: '2026-08-03',
    title: 'QuickBooks Online Integration',
    items: [
      'Connect your QuickBooks Online company via OAuth and sync sales, payments, customers, and refunds automatically.',
      'Post inventory, payroll, and waste events as QuickBooks journal entries from your configured chart of accounts.',
      'Import your QuickBooks chart of accounts, customers, vendors, tax codes, and payment methods in one click.',
      'Built on the shared integrations framework — works alongside internal accounting and ready for future providers like Xero.',
    ],
  },
  {
    date: '2026-07-30',
    title: 'Inventory dashboard issuance date filters',
    items: [
      'Issuance and other ledger movements now match report date filters correctly (business_date no longer compared to full date-times).',
      'Dashboard document KPIs (issues, purchases, etc.) use app-timezone datetime bounds so “Today” includes local-midnight documents.',
    ],
  },
  {
    date: '2026-07-30',
    title: 'Inventory ledger business date timezone',
    items: [
      'Ledger business_date now uses the app timezone instead of UTC, so issuance and other movements no longer appear one day behind created_at.',
      'Existing ledger rows are corrected by migration backfill 2026_07_30_ledger_business_date_tz.',
    ],
  },
  {
    date: '2026-07-30',
    title: 'Inventory dashboard refresh',
    items: [
      'Inventory dashboard covers transfers, production, buffet, adjustments, stock value, and below-reorder alerts.',
      'Issuance vs theoretical consumption (recipe × paid sales) is shown by item for the selected period.',
      'Today’s sales/inventory pulse, projected inventory needed for today, and sales-based runout forecast are included.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Kitchen reconciliation revision details',
    items: [
      'Click a revision in kitchen reconciliation history to open a modal with who changed it, snapshots, and field-level diffs.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Keyboard navigation in count grids',
    items: [
      'Kitchen reconciliation and buffet closing grids support Ctrl/Cmd + arrow keys to move between editable cells.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Kitchen reconciliation theoretical consumption',
    items: [
      'Theoretical (system) consumption is restored: sold dishes for the location’s linked POS kitchen are exploded via recipes into ingredient quantities for the business-date window.',
      'Reconciliation stock identity remains location (opening, issued, transfers). If a location has no linked kitchen, generate still works and theoretical stays 0.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Kitchen reconciliation by location',
    items: [
      'Kitchen reconciliation is keyed by inventory location: generate, load, discard, opening, issued, and transfers use location only.',
      'Reconciliation headers store location; reports and dashboard show location.',
      'Run schema migration 2026_07_28_kitchen_reconciliation_location. Older kitchen-keyed reconciliations are not backfilled.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Location-first inventory cutover',
    items: [
      'Inventory operations (purchases, returns, issues, issue returns, adjustments, transfers, production, buffet) save and display location instead of store/kitchen.',
      'Inventory dashboard, summary, and reports filter and show location.',
      'No inventory backfill — older store-only rows may show a blank location until edited.',
    ],
  },
  {
    date: '2026-07-28',
    title: 'Kitchen reconciliation generate fix',
    items: [
      'Generate Reconciliation no longer hangs: paid-order consumption uses indexed datetime filters, and missed-day stubs no longer re-scan sales for every skipped day.',
      'Generate also avoids loading dish photo blobs and nested order subqueries that could freeze large databases.',
      'Fixed hang after revision insert: revision snapshots no longer embed every line item (huge websocket payloads), and line reload uses a light item meta query.',
      'Fixed Surreal hang from bare record ids (recordToString stripped table prefixes); all binds now use full table:id via toQueryRecordId.',
      'Missed-day backfill for Generate is header-only (no per-day line inserts), so generating today after a date gap no longer freezes.',
    ],
  },
  {
    date: '2026-07-27',
    title: 'Currency symbol display',
    items: [
      'Settings → Currency symbol lets you show or hide the currency symbol next to amounts on screen and on printed receipts independently.',
    ],
  },
  {
    date: '2026-07-27',
    title: 'FBR/PRA line ItemCode and ItemName',
    items: [
      'Fiscal invoice lines now include compulsory ItemCode (dish number) and ItemName so FBR/PRA no longer reject posts with “Item Code/Name is required”.',
    ],
  },
  {
    date: '2026-07-26',
    title: 'Order fiscal report',
    items: [
      'New Order Fiscal report (Reports → Orders) lists FBR/PRA fiscal invoice submissions per order with provider, fiscal invoice number, status, QR availability and errors.',
      'Filter by date range, fiscal provider, and submission status, with summaries by provider and by status.',
    ],
  },
  {
    date: '2026-07-26',
    title: 'Fiscal invoice API proxy',
    items: [
      'FBR/PRA fiscal invoice submission is proxied through the API server so the browser no longer calls authority URLs directly (fixes CORS failures at settlement).',
    ],
  },
  {
    date: '2026-07-26',
    title: 'Hierarchical permissions and Manage hardening',
    items: [
      'Role permissions now use stable hierarchical IDs (section.resource.action), so the same label in Reports vs Inventory/Summary/Settings no longer share one grant.',
      'Manage (Admin) create, update, delete, and import actions require their own permissions (e.g. admin.dishes.create) — tab access alone is no longer enough.',
      'Existing roles are remapped by the access-modules backfill (view only for Admin resources). Review roles and assign create/update/delete/import where staff should keep editing Manage data.',
    ],
  },
  {
    date: '2026-07-25',
    title: 'CSV import create, update, upsert',
    items: [
      'CSV import for dishes, categories, tables, inventory items, and accounts supports Create, Update, and Upsert modes.',
      'Choose match columns in a multi-select; update/upsert find existing rows by those fields and merge or insert accordingly.',
      'CSV imports are limited to a configurable max size (VITE_MAX_CSV_UPLOAD_BYTES, default 2 MB); other uploads use VITE_MAX_UPLOAD_BYTES (default 500 KB).',
    ],
  },
  {
    date: '2026-07-25',
    title: 'Correct wall-clock times',
    items: [
      'Timestamps now use the system wall clock (Luxon) instead of a monotonic clock that could drift hours behind after long sessions or device sleep.',
      'KOT, bills, refunds, and other receipts format times in the app timezone (VITE_APP_TIMEZONE) so printed times match the POS.',
    ],
  },
  {
    date: '2026-07-25',
    title: 'Role modules view',
    items: [
      'Admin → Users → Roles shows a modules count instead of tagging every permission on the table.',
      'Click the count to open a searchable modal with modules grouped by area.',
    ],
  },
  {
    date: '2026-07-24',
    title: 'Bill print tracking and copies',
    items: [
      'Temp and final bill prints are tracked per order; a print icon marks orders that already had a temp bill.',
      'Settings → Print options (beside printers) sets copies per print type and max temp/final attempts (0 = unlimited).',
      'Exceeding the attempt limit requires manager approval via Override print limit. The unused Prints field was removed from the printer form.',
    ],
  },
  {
    date: '2026-07-24',
    title: 'Consumption vs issuance',
    items: [
      'Consumption report and AI Report now use recipe ingredient qty × sold (Paid) dishes — not inventory issuance.',
      'AI can query issuance separately via get_issuance; Sale vs Consumption compares sales, recipe consumption, issuance, and purchases.',
    ],
  },
  {
    date: '2026-07-24',
    title: 'AI usage limits',
    items: [
      'AI Report completions can be capped per day and per month via AI_DAILY_LIMIT / AI_MONTHLY_LIMIT on the api service (VPS installs).',
      'Set AI_ENABLED=false to hard-block AI. Leave limits unset for unlimited use (typical for local installs with a customer-owned key).',
      'AI Report shows remaining quota when limits are configured and clear errors when disabled or over quota.',
    ],
  },
  {
    date: '2026-07-24',
    title: 'Purchase order report and pricing',
    items: [
      'New Purchase Order report under Reports → Inventory with date, status, supplier, item, and created-by filters.',
      'Creating a purchase order now shows previous purchase price per item and auto-fills the line price (last purchase, then catalog cost).',
      'AI Report can answer purchase order questions via the new get_purchase_orders tool (separate from ledger purchase movements).',
    ],
  },
  {
    date: '2026-07-24',
    title: 'Inventory list totals',
    items: [
      'Purchase orders, purchases, returns, issues, issue returns, waste, and adjustments list tables now show document totals matching receipt amounts.',
    ],
  },
  {
    date: '2026-07-24',
    title: 'Current Inventory ledger posting',
    items: [
      'Purchase returns, issue returns, and waste now post to the inventory ledger so Current Inventory updates immediately.',
      'Production batches post production_input / production_output ledger rows; buffet close and kitchen verification post their waste documents to the ledger.',
      'Re-run the inventory ledger backfill script if older returns, waste, production, or buffet movements still show unchanged quantities.',
    ],
  },
  {
    date: '2026-07-23',
    title: 'Purchase order approval',
    items: [
      'Purchase orders now start as Draft, then Submit for approval → Approved (or Reject back to Draft).',
      'Only Approved purchase orders can be used when creating a purchase; fulfillment still marks the PO Fulfilled.',
      'New protected module Approve Purchase Orders controls who can approve or reject submitted POs (grant under Admin → Roles).',
      'Existing Pending purchase orders are migrated to Approved so they remain usable for purchase.',
    ],
  },
  {
    date: '2026-07-23',
    title: 'Stock transfers update location quantities',
    items: [
      'Stock transfers now post transfer_out / transfer_in ledger rows so Current Inventory decreases at the source location and increases at the destination.',
      'Re-run the inventory ledger backfill script if older location-based transfers still show unchanged quantities.',
    ],
  },
  {
    date: '2026-07-23',
    title: 'Gateway auth stability',
    items: [
      'Fixed Reports opening in a new tab under gateway auth (session tokens are shared across tabs; Login no longer redirect-loops).',
      'Database queries wait while Surreal is connecting and stay quiet when there is no POS session, so integrations no longer spam errors on the login screen.',
      'Gateway mode refreshes expired Surreal DB tokens automatically (or returns to login if the POS session is gone).',
    ],
  },
  {
    date: '2026-07-22',
    title: 'Inventory print pages and report polish',
    items: [
      'Inventory receipts open on a dedicated print URL so they can be linked from purchase, issue, and waste reports.',
      'Tax report shows tax percent alongside tax amount.',
      'Accounts reports and journal entry date filters use Ant Design date-time pickers.',
      'Current inventory detail modal shows item name/code for ledger movements.',
    ],
  },
  {
    date: '2026-07-22',
    title: 'Optional auth gateway',
    items: [
      'Optional auth gateway keeps Surreal root credentials off the browser when VITE_GATEWAY_AUTH is enabled.',
      'Payment, print, tracking, and API sidecars can require a POS session JWT; payment webhooks fail closed unless signatures verify (or an explicit unsigned opt-in).',
      'Legacy direct-Surreal mode remains available via feature flags for rollback.',
    ],
  },
  {
    date: '2026-07-22',
    title: 'Auto lock, logout, and clock-out',
    items: [
      'Settings → Session security: per-user idle timeout that locks or logs out after inactivity (choose one action).',
      'Settings → Auto clock-out: global policy to clock out at shift end (scheduled shift preferred, else assigned shift) and/or a fixed daily time.',
    ],
  },
  {
    date: '2026-07-21',
    title: 'System printers for shared terminals',
    items: [
      'Settings → Printers: assign system printers on this browser/terminal and switch to use them instead of per-user printers for temp, final, refund, and summary.',
      'Delivery print still uses user or global settings so shared terminals do not override delivery routing.',
    ],
  },
  {
    date: '2026-07-21',
    title: 'Browser tab titles',
    items: [
      'Browser tabs now show the current screen and sub-screen name (e.g. Purchases | Inventory).',
    ],
  },
  {
    date: '2026-07-21',
    title: 'Forms, time pickers, and tooltips',
    items: [
      'Form inputs now keep values when editing records (react-hook-form Controller wiring).',
      'Time fields use the Ant Design TimePicker instead of the native browser control.',
      'Icon-only action buttons show localized tooltips and accessible labels.',
      'CSV import modals can export current records in the same template format for edit-and-reimport.',
    ],
  },
  {
    date: '2026-07-20',
    title: 'Inventory location posting',
    items: [
      'Re-print KOT from the kitchen screen when a ticket is missed.',
      'Final bills print QR codes from all successful fiscal providers (e.g. FBR and PRA), each with its authority label.',
      'Fixed inventory posting when purchases or issues still reference stores or kitchens — they now resolve to stock locations.',
      'Clearer errors when a document line is missing a location or an inventory transaction fails.',
      'Fixed purchase extras field schema for landed cost and other purchase metadata.',
    ],
  },
  {
    date: '2026-07-19',
    title: 'Welcome to POSR',
    items: [
      'Added change log component, can be viewed again from settings.',
      '** AI Report now available to test via Reports > AI > AI Report',
      'Updated inventory operations. Merged stores and kitchens into locations.',
      'Fixed Inventory > Adjustments',
      'Added landed cost in purchase.',
      'Bill receipts can now be translated into selected language.',
      'Fixed a bug in integration.',
      'Closing now hides system payments and allows to print after day closing.'
    ],
  }
];

export const getLatestRelease = (): ReleaseNotes | undefined => RELEASES[0];

/** Date of the newest release — used to decide when to auto-open What's New. */
export const LATEST_RELEASE_DATE = getLatestRelease()?.date ?? '';
