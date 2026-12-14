# How to: Fiscal integrations

Enable FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off.

### Step 1 — Enable and configure

1. Integrations → enable FBR, PRA, or KRA.
2. Configuration → credentials and item/device sync.

![Fiscal provider configuration.](images/en/howto-fiscal-config.png)

*Fiscal provider configuration.*

### Step 2 — Pay and queue retry

1. Pay an order; confirm fiscal invoice/QR when required.
2. Integrations → Queue → retry failures after fixing config.

![Fiscal queue retry.](images/en/howto-fiscal-queue.png)

*Fiscal queue retry.*
