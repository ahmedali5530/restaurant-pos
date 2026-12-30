'use strict';

// Module registry — the extensibility point of this service.
//
// To add a new backend service, create a folder under `src/modules/<name>/`
// exposing an Express router, then add one entry to the array below:
//
//   { name: 'reports', basePath: '/reports', router: require('./reports/reports.routes') }
//
// `server.js` mounts each router at its `basePath`. Nothing else needs to change.

const modules = [
  {
    name: 'ai',
    basePath: '/ai',
    router: require('./ai/ai.routes'),
  },
  {
    name: 'fiscal',
    basePath: '/fiscal',
    router: require('./fiscal/fiscal.routes'),
  },
  {
    name: 'integrations',
    basePath: '/integrations',
    router: require('./integrations/integrations.routes'),
    webhookRouter: require('./integrations/integrations.webhook.routes').webhookRouter,
  },
  {
    name: 'notifications',
    basePath: '/notifications',
    router: require('./notifications/notifications.routes'),
    webhookRouter: require('./notifications/whatsapp.webhook.routes').webhookRouter,
  },
  {
    name: 'automation',
    basePath: '/automation',
    router: require('./automation/automation.routes'),
  },
  {
    name: 'loyalty',
    basePath: '/loyalty',
    router: require('./loyalty/loyalty.routes'),
  },
];

module.exports = { modules };
