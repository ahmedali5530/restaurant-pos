# Cart

The cart holds items for the current seat or guest. From the cart you send lines to the kitchen or open the full payment screen.

### Cart panel

The right-hand cart lists new lines (not yet sent) and previously ordered lines for the open check.

1. New lines appear at the top; sent (old) lines appear below a separator.
2. Tap a line to select it for cart actions (quantity, hold, void new lines, etc.).
3. Use seats when splitting one table check across guests.

> _Screenshot pending: `cart-panel.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### To kitchen, Pay now, Cancel

1. To kitchen saves the order and sends new items to kitchen workflows/print when configured, then returns to the floor when tables are used.
2. Pay now saves the order if needed and opens the full payment screen (see the Payment chapter).
3. Cancel drops new cart lines (or returns) according to current cart rules.

> _Screenshot pending: `cart-payment-actions.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Hold and fire

Hold keeps selected new lines from kitchen until you fire them. Fire sends held lines to kitchen workflows/print.

1. Select one or more new cart lines.
2. Tap Hold to mark them held (they stay on the check but are not sent).
3. When ready, select held lines and tap Fire to send to kitchen.

**Fields**

- **Hold** — Marks selected new lines as held; skips kitchen send until fire.
- **Fire** — Sends held lines to kitchen stages / KOT print.

![Cart hold and fire actions.](images/en/cart-hold-fire.png)

*Cart hold and fire actions.*

### Seats and copy

Seats split one table check across guests. Copy duplicates selected lines onto the current seat.

1. Use the Seat control to switch seats or add a new seat.
2. Select lines and tap Copy to duplicate them on the active seat.
3. Send or pay when all seats are ready.

**Fields**

- **Seat** — Active guest seat; new lines attach to this seat.
- **Copy** — Duplicates selected cart lines onto the current seat.

![Seat selector and copy action.](images/en/cart-seats-copy.png)

*Seat selector and copy action.*

### Send to kitchen (KOT)

To kitchen saves the order and routes new (non-held) lines to kitchen printers and boards.

1. Confirm lines and seats.
2. Tap To kitchen.
3. New lines print/route per kitchen assignment; you return to the floor when tables are used.

![To kitchen action on the cart.](images/en/cart-to-kitchen.png)

*To kitchen action on the cart.*
