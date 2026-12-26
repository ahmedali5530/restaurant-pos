'use strict';

const fs = require('fs');
const path = require('path');
const { getClient } = require('../../lib/surreal-client');
const { rowsOf, recordId } = require('./helpers');

const LIVE_KINDS = [
  'sync_conflicts',
  'purchase_reorder',
  'stock_availability',
  'excessive_staff_actions',
  'anomaly_detection',
];

const DEFAULT_THRESHOLD = 5;
const DEFAULT_WINDOW_MINUTES = 60;

function liveKindOf(rule) {
  return String(rule?.live_kind || '').trim();
}

function liveThreshold(rule) {
  const value = Number(rule?.live_threshold);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_THRESHOLD;
}

function liveWindowMinutes(rule) {
  const value = Number(rule?.live_window_minutes);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : DEFAULT_WINDOW_MINUTES;
}

function fingerprint(parts) {
  return parts.map((part) => String(part ?? '')).filter(Boolean).sort().join('|') || 'none';
}

function normalizeKey(value) {
  const id = recordId(value);
  const colon = id.lastIndexOf(':');
  return colon >= 0 ? id.slice(colon + 1) : id;
}

function reorderLevel(item, locationId) {
  const levels = item?.reorder_levels;
  if (!levels || typeof levels !== 'object') return 0;
  const target = normalizeKey(locationId);
  for (const [key, value] of Object.entries(levels)) {
    if (normalizeKey(key) === target) {
      const num = Number(value);
      return Number.isFinite(num) && num > 0 ? num : 0;
    }
  }
  return 0;
}

function detectorPath() {
  const candidates = [
    path.resolve(__dirname, '../../../../migrations/scripts/anomaly-detector.cjs'),
    path.resolve(__dirname, '../../../../../migrations/scripts/anomaly-detector.cjs'),
    '/repo-migrations/scripts/anomaly-detector.cjs',
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

async function ledgerEnabled(db) {
  const rows = rowsOf(await db.query(
    `SELECT values FROM setting WHERE key = 'inventory_settings' AND is_global = true LIMIT 1`,
  ));
  const values = rows[0]?.values;
  if (!values || typeof values !== 'object') return true;
  return values.inventory_ledger_enabled !== false;
}

async function loadLedgerNets(db) {
  const rows = rowsOf(await db.query(
    `SELECT inventory_item, inventory_location, math::sum(quantity_change) AS net
     FROM inventory_ledger
     GROUP BY inventory_item, inventory_location`,
  ));
  const nets = new Map();
  for (const row of rows) {
    nets.set(`${recordId(row.inventory_item)}::${recordId(row.inventory_location)}`, Number(row.net ?? 0));
  }
  return nets;
}

function stockFor(nets, itemId, locationId) {
  return Number(nets.get(`${recordId(itemId)}::${recordId(locationId)}`) ?? 0);
}

function totalStock(nets, itemId) {
  const prefix = `${recordId(itemId)}::`;
  let total = 0;
  for (const [key, value] of nets.entries()) {
    if (key.startsWith(prefix)) total += Number(value) || 0;
  }
  return total;
}

function supplierNameOf(item) {
  const suppliers = Array.isArray(item?.suppliers) ? item.suppliers : [];
  for (const supplier of suppliers) {
    const name = String(supplier?.name ?? '').trim();
    if (name) return name;
  }
  return '';
}

async function evaluateSyncConflicts(rule) {
  const db = await getClient();
  const windowMinutes = liveWindowMinutes(rule);
  const rows = rowsOf(await db.query(
    `SELECT operation_id, terminal_id, code, message, created_at
     FROM sync_conflict
     WHERE created_at > time::now() - ${windowMinutes}m
     ORDER BY created_at DESC
     LIMIT 50`,
  ));
  if (!rows.length) return null;
  const lines = rows.map((row) => {
    const terminal = row.terminal_id || 'unknown terminal';
    return `${row.operation_id || recordId(row.id)} · ${terminal} · ${row.code || 'CONFLICT'}: ${row.message || 'Conflict'}`;
  });
  return {
    fingerprint: fingerprint(rows.map((row) => row.operation_id || recordId(row.id))),
    title: `${rule.name}: sync conflicts`,
    body: [
      `${rows.length} sync conflict(s) in the last ${windowMinutes} minutes.`,
      'Terminals already retry automatically. Remaining conflicts need Sync all or a manual repair.',
      ...lines,
    ].join('\n'),
  };
}

async function evaluatePurchaseReorder(rule) {
  const db = await getClient();
  if (!(await ledgerEnabled(db))) return null;
  const [items, locations, nets] = await Promise.all([
    rowsOf(await db.query(
      `SELECT id, name, price, reorder_levels, suppliers
       FROM inventory_item
       WHERE deleted_at = none
       FETCH suppliers`,
    )),
    rowsOf(await db.query(`SELECT id, name FROM inventory_location WHERE is_active = true`)),
    loadLedgerNets(db),
  ]);
  const locationName = new Map(locations.map((row) => [recordId(row.id), row.name || recordId(row.id)]));
  const findings = [];
  for (const item of items) {
    for (const location of locations) {
      const level = reorderLevel(item, location.id);
      if (level <= 0) continue;
      const quantity = stockFor(nets, item.id, location.id);
      if (quantity >= level) continue;
      const suggested = Math.max(level - quantity, 0);
      findings.push({
        itemId: recordId(item.id),
        itemName: item.name || recordId(item.id),
        locationId: recordId(location.id),
        locationName: locationName.get(recordId(location.id)) || recordId(location.id),
        quantity,
        level,
        suggested,
        price: Number(item.price ?? 0) || 0,
        supplierName: supplierNameOf(item),
      });
    }
  }
  if (!findings.length) return null;
  const purchaseLines = findings
    .filter((row) => row.supplierName && row.suggested > 0)
    .map((row) => ({
      item: row.itemName,
      quantity: row.suggested,
      price: row.price,
      supplier: row.supplierName,
      location: row.locationName,
      post: false,
      comments: `Live reorder: stock ${row.quantity} below ${row.level}`,
    }));
  return {
    fingerprint: fingerprint(findings.map((row) => `${row.itemId}:${row.locationId}`)),
    title: `${rule.name}: items to purchase`,
    body: [
      `${findings.length} item location(s) are below reorder level.`,
      ...findings.map((row) => `${row.itemName} @ ${row.locationName}: stock ${row.quantity}, reorder ${row.level}, suggest ${row.suggested}`),
      purchaseLines.length
        ? 'A purchase proposal is waiting in the inbox. Nothing is saved until a recipient confirms.'
        : 'Add a supplier on the item to propose the purchase automatically.',
    ].join('\n'),
    proposal: purchaseLines.length
      ? { toolName: 'propose_create_purchases', args: { purchases: purchaseLines } }
      : null,
  };
}

async function evaluateStockAvailability(rule) {
  const db = await getClient();
  if (!(await ledgerEnabled(db))) return null;
  const [dishes, recipes, nets] = await Promise.all([
    rowsOf(await db.query(
      `SELECT id, name, available FROM menu_item WHERE deleted_at = none AND (available = true OR available = none)`,
    )),
    rowsOf(await db.query(
      `SELECT menu_item, item, quantity FROM menu_item_recipe WHERE menu_item != none AND item != none`,
    )),
    loadLedgerNets(db),
  ]);
  const recipesByDish = new Map();
  for (const recipe of recipes) {
    const dishId = recordId(recipe.menu_item);
    if (!recipesByDish.has(dishId)) recipesByDish.set(dishId, []);
    recipesByDish.get(dishId).push(recipe);
  }
  const findings = [];
  for (const dish of dishes) {
    const lines = recipesByDish.get(recordId(dish.id)) || [];
    if (!lines.length) continue;
    let portions = Infinity;
    const shortages = [];
    for (const line of lines) {
      const need = Number(line.quantity ?? 0);
      if (!(need > 0)) continue;
      const stock = totalStock(nets, line.item);
      const possible = Math.floor(stock / need);
      portions = Math.min(portions, possible);
      if (possible < 1) {
        shortages.push(`stock ${stock} needs ${need}`);
      }
    }
    if (!Number.isFinite(portions) || portions >= 1) continue;
    findings.push({
      id: recordId(dish.id),
      name: dish.name || recordId(dish.id),
      portions: Math.max(0, portions),
      shortages,
    });
  }
  if (!findings.length) return null;
  return {
    fingerprint: fingerprint(findings.map((row) => row.id)),
    title: `${rule.name}: dishes out of stock`,
    body: [
      `${findings.length} available dish(es) cannot be made from live inventory.`,
      ...findings.map((row) => `${row.name}: ${row.shortages.join('; ')}`),
      'A dish update proposal is waiting in the inbox. Dishes stay on the menu until a recipient confirms.',
    ].join('\n'),
    proposal: {
      toolName: 'propose_update_dishes',
      args: {
        dishes: findings.map((row) => ({
          id: row.id,
          name: row.name,
          available: false,
        })),
      },
    },
  };
}

async function countByUser(db, table, userField, windowMinutes) {
  return rowsOf(await db.query(
    `SELECT ${userField} AS actor, count() AS cnt
     FROM ${table}
     WHERE created_at > time::now() - ${windowMinutes}m
       AND ${userField} != none
     GROUP BY actor
     FETCH actor`,
  ));
}

async function evaluateExcessiveStaffActions(rule) {
  const db = await getClient();
  const windowMinutes = liveWindowMinutes(rule);
  const threshold = liveThreshold(rule);
  const [voids, refunds, discounts] = await Promise.all([
    countByUser(db, 'order_void', 'deleted_by', windowMinutes),
    countByUser(db, 'order_refund', 'logged_in_user', windowMinutes),
    countByUser(db, 'order_discount', 'applied_by', windowMinutes),
  ]);
  const byUser = new Map();
  const add = (rows, key) => {
    for (const row of rows) {
      const actor = row.actor;
      const id = recordId(actor?.id || actor);
      if (!id) continue;
      const current = byUser.get(id) || {
        id,
        name: `${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim() || id,
        voids: 0,
        refunds: 0,
        discounts: 0,
      };
      current[key] = Number(row.cnt ?? 0);
      byUser.set(id, current);
    }
  };
  add(voids, 'voids');
  add(refunds, 'refunds');
  add(discounts, 'discounts');
  const findings = [...byUser.values()]
    .map((row) => ({ ...row, total: row.voids + row.refunds + row.discounts }))
    .filter((row) => row.total >= threshold)
    .sort((a, b) => b.total - a.total);
  if (!findings.length) return null;
  return {
    fingerprint: fingerprint(findings.map((row) => `${row.id}:${row.total}`)),
    title: `${rule.name}: excessive voids, discounts, or refunds`,
    body: [
      `Staff at or above ${threshold} sensitive actions in the last ${windowMinutes} minutes:`,
      ...findings.map((row) => `${row.name}: ${row.voids} voids, ${row.discounts} discounts, ${row.refunds} refunds`),
    ].join('\n'),
  };
}

function detectorDb(db) {
  return {
    query: async (sql, params) => {
      const result = await db.query(sql, params);
      return [rowsOf(result)];
    },
  };
}

async function evaluateAnomalyDetection(rule) {
  const db = await getClient();
  const file = detectorPath();
  let result = { emitted: 0, skipped: 0 };
  if (file) {
    try {
      const detector = require(file);
      result = await detector.runOnce(detectorDb(db));
    } catch (error) {
      result = { emitted: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
    }
  }
  const openAlerts = rowsOf(await db.query(
    `SELECT id, rule_name, actor_login, source_ip, count, severity, emitted_at
     FROM security_alerts
     WHERE status = 'open'
     ORDER BY emitted_at DESC
     LIMIT 20`,
  ));
  if (!openAlerts.length && !(result?.emitted > 0)) return null;
  return {
    fingerprint: fingerprint([
      `emitted:${result?.emitted ?? 0}`,
      ...openAlerts.map((row) => recordId(row.id)),
    ]),
    title: `${rule.name}: security anomalies`,
    body: [
      file
        ? (result?.error
          ? `Anomaly detector could not finish: ${result.error}`
          : `Anomaly detector emitted ${result?.emitted ?? 0} new alert(s), skipped ${result?.skipped ?? 0} duplicate(s).`)
        : 'Anomaly detector script is not available on this host; listing open security alerts only.',
      `${openAlerts.length} open security alert(s):`,
      ...openAlerts.map((row) => `${row.rule_name}: ${row.actor_login || row.source_ip || 'unknown'} (${row.severity || 'warning'})`),
    ].join('\n'),
  };
}

async function evaluateLiveRule(rule) {
  const kind = liveKindOf(rule);
  if (kind === 'sync_conflicts') return evaluateSyncConflicts(rule);
  if (kind === 'purchase_reorder') return evaluatePurchaseReorder(rule);
  if (kind === 'stock_availability') return evaluateStockAvailability(rule);
  if (kind === 'excessive_staff_actions') return evaluateExcessiveStaffActions(rule);
  if (kind === 'anomaly_detection') return evaluateAnomalyDetection(rule);
  throw new Error(`Unsupported live_kind: ${kind || '(empty)'}`);
}

function liveRunKey(rule, finding) {
  return `live:${liveKindOf(rule)}:${finding?.fingerprint || 'none'}`;
}

module.exports = {
  LIVE_KINDS,
  DEFAULT_THRESHOLD,
  DEFAULT_WINDOW_MINUTES,
  evaluateLiveRule,
  liveKindOf,
  liveThreshold,
  liveWindowMinutes,
  liveRunKey,
  fingerprint,
  reorderLevel,
};
