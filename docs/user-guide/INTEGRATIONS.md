# Integrations

Integrations connect POSR to external accounting, fiscal, logging, and inventory providers. Enable providers, configure credentials, and monitor health and the outbound queue.

### Open Integrations

1. Sign in with a user that has integrations access.
2. Tap Integrations in the sidebar.
3. The screen opens on the Providers tab by default.

> _Screenshot pending: `integrations-overview.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Tab navigation

Tabs cover provider list, configuration, health checks, and the sync queue. Switching tabs may require manager PIN approval.

1. Providers lists available connectors and enable/disable switches.
2. Configuration holds credentials and provider-specific settings.
3. Health and Queue show runtime status and pending jobs.

> _Screenshot pending: `integrations-tabs.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Providers

1. Review each provider card: name, category, version, and enabled state.
2. Use the switch to enable or disable a provider (approval may be required).
3. Tap Configure to open that provider on the Configuration tab.

> _Screenshot pending: `integrations-providers.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Configuration

Configuration stores secrets and mapping options for the selected provider.

1. Select a provider from the dropdown or arrive via Configure.
2. Fill required fields (API keys, company IDs, account mappings, etc.).
3. Connect or run initial sync when the provider supports OAuth or bulk sync.

> _Screenshot pending: `integrations-configuration.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Health

1. Open the Health tab to see provider status snapshots.
2. Healthy providers can send events; failing ones need configuration or network checks.
3. Refresh happens when you open Integrations or after enable/disable.

> _Screenshot pending: `integrations-health.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Queue

The queue holds outbound jobs waiting to sync to external systems.

1. Open the Queue tab to inspect pending, retrying, or failed jobs.
2. Jobs update automatically while the tab is open.
3. Failed jobs usually clear after fixing configuration and retrying.

> _Screenshot pending: `integrations-queue.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### FBR (fiscal)

Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.

1. Open Integrations → Providers and enable FBR.
2. Configure credentials and device mapping on Configuration.
3. Pay a test order and confirm fiscal invoice / QR on the receipt path.
4. Use Queue to retry failed submissions.

**Fields**

- **Credentials / POS ID** — FBR device and auth fields required for submission.

![FBR provider configuration.](images/en/integrations-fbr.png)

*FBR provider configuration.*

### PRA (fiscal)

1. Enable PRA on Providers.
2. Enter PRA credentials and mappings.
3. Settle an order and verify fiscal status; retry from Queue if needed.

![PRA provider configuration.](images/en/integrations-pra.png)

*PRA provider configuration.*

### KRA (fiscal)

Kenya KRA fiscal device integration, including item sync and overrides when configured.

1. Enable KRA and open Configuration.
2. Sync items/devices as required by the provider panel.
3. Pay an order and confirm fiscal response; use overrides only when policy allows.

**Fields**

- **Item sync** — Pushes sellable items to the fiscal device catalog.
- **Overrides** — Admin-only adjustments when the device requires manual correction.

![KRA provider configuration.](images/en/integrations-kra.png)

*KRA provider configuration.*

### QuickBooks

1. Enable QuickBooks and connect OAuth / company.
2. Map accounts and tax codes.
3. Run sync and monitor Health / Queue.

![QuickBooks configuration.](images/en/integrations-quickbooks.png)

*QuickBooks configuration.*

### Internal providers and queue

1. Review internal logging / accounting event providers on Providers.
2. Open Queue for pending, retrying, and failed outbound jobs.
3. Fix configuration, then retry failed jobs.

![Integration queue detail.](images/en/integrations-queue-deep.png)

*Integration queue detail.*
