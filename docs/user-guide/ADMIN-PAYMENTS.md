# Payment types, taxes, and order types

Configure how orders are classified and settled: payment methods, tax rules, and service types (dine-in, delivery, etc.).

### Payment types

1. Open the Payment types tab.
2. Define Cash, Card, and custom tenders shown on the payment screen.
3. Set sort order and whether a type requires reference or change calculation.

> _Screenshot pending: `admin-payments-types.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Taxes

Taxes apply to dishes and appear on receipts and reports.

1. Open the Taxes tab.
2. Create tax rates and link them to applicable items or order types.
3. Save so new orders calculate tax correctly.

> _Screenshot pending: `admin-payments-taxes.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Order types

1. Open the Order types tab.
2. Configure dine-in, takeaway, delivery, and other service modes.
3. Order types drive kitchen routing, reporting, and default behaviors.

> _Screenshot pending: `admin-payments-order-types.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Extras

Extras are automatic surcharges linked to payment types, order types, or tables (e.g. service fees or cover charges).

1. Open the Extras tab.
2. Create extras with name, amount, and applicability rules.
3. Save so qualifying orders include the surcharge on payment.

> _Screenshot pending: `admin-extras.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Payment type form

Payment types include local methods and Remote gateway types that delegate to Stripe, PayPal, etc.

1. Open Admin → Payments → Types.
2. Add name, priority, and type (Cash, Card, Remote, …).
3. For Remote: pick gateway provider, mode (test/live), and API keys.
4. Optionally link tax and automatic discounts.
5. Save — type appears on payment screen and table restrictions.

**Fields**

- **Name** — Label on payment screen buttons.
- **Priority** — Sort order among payment methods.
- **Type** — Behavior profile — choose Remote to enable gateway fields.
- **Gateway provider** — Stripe, PayPal, or other integrated processor.
- **Gateway mode** — Test vs. live credentials.
- **public_key** — Client-side or publishable API key for the gateway.
- **secret_key** — Server-side secret used to capture charges.
- **webhook_secret** — Validates asynchronous payment callbacks.
- **client_id / client_secret** — OAuth-style gateways that use paired credentials.
- **merchant_id / integrity_salt** — Provider-specific merchant and hash fields.
- **Tax** — Default tax rule applied when this type is used.
- **Discounts** — Auto-applied discount rules tied to the payment method.

> _Screenshot pending: `admin-payments-type-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Tax form

1. Open Payments → Taxes.
2. Define name, rate, and inclusive/exclusive behavior.
3. Save — assign to payment types or order defaults.

**Fields**

- **Name** — Tax label on receipts.
- **Rate** — Percentage applied to taxable amounts.
- **Inclusive** — When true, tax is embedded in displayed prices.

> _Screenshot pending: `admin-payments-tax-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Order type form

1. Open Payments → Order types.
2. Set name and behavior flags (dine-in, takeaway, delivery).
3. Save — used on tables, POS, and reporting.

**Fields**

- **Name** — Order type shown on checks and filters.
- **Priority** — Sort order in selectors.
- **Default** — Pre-selected type for new orders when applicable.

> _Screenshot pending: `admin-payments-order-type-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Extra (service charge) form

Extras add automatic surcharges (service charge, coperto) by payment or order context.

1. Open Payments → Extras.
2. Name the charge and set amount or percent.
3. Configure when it applies (order type, payment type, etc.).
4. Save — qualifying orders include the surcharge.

**Fields**

- **Name** — Surcharge label on guest receipt.
- **Amount / rate** — Fixed currency or percent of eligible total.
- **Taxable** — Whether tax is calculated on the surcharge.
- **Auto apply rules** — Links to order types, payment types, or floors.

> _Screenshot pending: `admin-payments-extra-form.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Points payment type

1. Open Manage → Payment types → Add.
2. Set kind to Points.
3. Set **Points per currency unit** (how many points equal 1 currency unit).
4. Optionally set minimum and maximum redeem points.
5. Save — Points appears on Payment and Quick Order. Redeeming still requires an attached customer.

**Fields**

- **Kind: Points** — Enables loyalty points tender behavior.
- **Name** — Label on the tender panel.
- **Points per currency unit** — Conversion used when redeeming (default 100).
- **Minimum redeem points** — Smallest points quantity allowed on one tender.
- **Maximum redeem points** — Optional cap for one tender.

![Payment type form with Points kind.](images/en/admin-payments-points-form.png)

*Payment type form with Points kind.*

### Remote gateway credentials

Remote kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).

1. Add or edit a payment type with kind Remote.
2. Choose gateway (Nano, Stripe, M-Pesa, …).
3. Fill credentials and test on a low-value order.

**Fields**

- **Gateway** — Remote adapter used at payment time.
- **API keys / account** — Provider secrets stored on the payment type.

![Remote payment type credentials.](images/en/admin-payments-remote-form.png)

*Remote payment type credentials.*
