# Quick Order

Quick Order (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues.

### Open Quick Order

Open from the sidebar when the quick module is enabled for your build and role.

1. Sign in with a user that can access Quick Order.
2. Tap Quick Order in the sidebar (or go to /quick).
3. The screen shows scan status, browse catalog, cart, and checkout.

![Quick Order screen with scan, browse, and cart.](images/en/quick-order-overview.png)

*Quick Order screen with scan, browse, and cart.*

### Barcode scan

USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.

1. Keep focus in the scan input (it refocuses after each scan).
2. Scan a product barcode or enter a PLU and press Enter.
3. Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).
4. Review scan status for the last code and any unknown-PLU warnings.

**Fields**

- **Scan input** — Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart.
- **Last scan** — Shows the most recent code for troubleshooting mis-scans.

![Scan status and barcode input.](images/en/quick-order-scan.png)

*Scan status and barcode input.*

### Browse catalog

When scanning is not enough, browse categories and dishes like a simplified menu.

1. Expand Browse if it is collapsed.
2. Pick a category, then tap a dish to add it.
3. Modifiers open when the dish requires them; complete the modal to add the line.

![Browse panel for tap-to-add dishes.](images/en/quick-order-browse.png)

*Browse panel for tap-to-add dishes.*

### Cart and quick checkout

The cart lists lines with qty edits. Quick checkout settles with a payment type without the full payment editor.

1. Adjust quantities on cart lines as needed.
2. Choose a payment type and amount in the quick checkout panel.
3. Tap Complete to settle, or open full Payment when you need tax/discount/tip editors.

**Fields**

- **Payment type** — Tender method for this sale (Cash, Card, Points, Remote when configured).
- **Amount** — Tendered amount; change shows when overpaid on cash-like types.
- **Complete** — Posts the sale and clears the cart for the next guest.
- **Full payment** — Opens the standard payment screen for advanced adjustments.

![Quick Order cart and checkout panel.](images/en/quick-order-cart.png)

*Quick Order cart and checkout panel.*
