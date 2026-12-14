# QR Table Ordering

## Purpose

Let guests order and pay from their own phone. Each table gets its own QR code; scanning it opens that table's menu. When the payment succeeds, the order is sent to the POS as a paid **Dine In** check and appears on the kitchen display straight away — no cashier needed. Guests can still order at the counter as usual.

## Features

- **One QR code per table** — generated automatically for every table; printable A4 sheet (2 per row)
- **Phone menu** — categories, search, dish options (sizes, add-ons) with required choices enforced, special requests
- **All payment types** — pick any combination of Cash, Card, Points, or Remote gateways (Stripe, PayPal, M-Pesa, Telebirr, Razorpay, JazzCash, …) under Manage → QR Ordering
- **Payment-type tax & auto discounts** — when the guest selects a tender, the server applies that payment type’s tax (or the fallback QR order tax) and matching automatic discounts
- **Coupons** — guests can enter a coupon code on the review screen; usage limits and stacking rules match the till
- **Customer on the order** — optional guest name (and M-Pesa phone) is stored as a `customer` record linked to the order
- **Same prices as the till** — the server recalculates every order from the menu; the phone never decides the price
- **Straight to the kitchen** — the paid order is written through the terminal sync protocol
- **Test payments** — try the whole flow without charging a card (orders are tagged `Test Payment`)
- **Per-table on/off and new code** — switch a table's code off, or make a new code if a printed one should stop working

## Setup

1. Manage → **QR Ordering**
2. Choose the **order type** for QR orders (usually *Dine In*)
3. Under **Payment methods**, select one or more payment types (Cash/Card complete without an online charge; Remote types use their gateway)
   - None listed? Create them first under Manage → Payment types
4. Check the **address customers' phones use** — it must be reachable from a phone (this computer's network address such as `http://192.168.x.x:5173`, or your public domain). `localhost` will not work.
5. Turn QR ordering **On** and **Save settings**
6. Tick the tables, click **Print QR codes**, and stick each code on its table

## Guest workflow

1. Scan the code on the table
2. Browse the menu, add dishes (pick options where required)
3. Review the order — optional name, kitchen note, coupon, and payment method
4. Pay (local tender places the order immediately; Stripe/PayPal/other remotes complete via their flow)
5. See the order number — the kitchen already has it

## Where QR orders show up in the POS

- **Kitchen** — immediately, like any fired order, with the table (e.g. `G5`), order number, options and notes
- **Orders** — status *Paid* (select *Paid* in the status filter; the default view only lists open checks)
- **Reports** — like any other paid sale; tags `QR Order` (and `Test Payment` for test orders); customer name appears when the guest entered one

## Business Rules

- For **remote** tenders, the order reaches the POS **only after** the payment provider confirms payment
- For **local** tenders (Cash/Card/Points), the order is marked paid immediately with that payment type (no online charge)
- Prices, taxes, discounts, coupons and options are always re-checked on the server; items that are no longer on the active menu are rejected
- Categories that only contain option dishes (e.g. extra toppings) are hidden from guests by default; change this under *Categories hidden from customers*
- Unpaid checkouts expire after one hour
- If a payment succeeds but the POS cannot be reached, the guest sees a message to show staff, and the order is listed under **Paid QR orders that did not reach the POS** with a **Send to POS again** button
- Turn **Test payments off** before real guests use it

## Technical notes

- Customer page: `order.html` (`src/self-order/`)
- API: gateway `/self-order/*` (`gateway/src/self-order/`), proxied on the **same origin** as the web app (Vite `server.proxy` in dev, nginx in production)
- Data: `setting:self_order` (settings), `self_order_table` (QR tokens), `self_order_checkout` (checkouts); orders are pushed as the virtual terminal `self-order`
- Pricing extras: `gateway/src/self-order/pricing-extras.js` (auto discounts + coupons)

### Cloud / reverse proxy

The phone always calls `/self-order/...` on the QR base URL. If that path is not proxied to the gateway, the static SPA fallback returns `index.html` (HTTP 200 HTML) and the page shows “Could not load the menu”.

Caddy example (web app on `:8480`, gateway on `:8441`):

```caddy
example.com {
    handle /self-order/* {
        reverse_proxy 127.0.0.1:8441
    }
    handle /auth/* {
        reverse_proxy 127.0.0.1:8441
    }
    handle /customer-display-api/* {
        reverse_proxy 127.0.0.1:8441
    }
    handle /backup/* {
        reverse_proxy 127.0.0.1:8441
    }
    handle /alerts* {
        reverse_proxy 127.0.0.1:8441
    }
    handle /rpc* {
        reverse_proxy 127.0.0.1:8441
    }
    handle {
        reverse_proxy 127.0.0.1:8480
    }
}
```

Set **Address customers’ phones use** to the public HTTPS origin (e.g. `https://posr.example.com`), not `localhost`.
