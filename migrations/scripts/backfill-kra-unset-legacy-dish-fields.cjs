'use strict';

/**
 * Strip leftover menu_item.kra_* keys after those columns were removed.
 *
 * SCHEMAFULL `REMOVE FIELD` drops the definition but leaves existing record
 * keys in place. A later MERGE/UPDATE then fails with:
 *   Found field 'kra_item_cls_cd', but no such field exists for table 'menu_item'
 *
 * The original backfill skipped empty/null values, so those keys were never
 * copied or cleared. This script copies any remaining non-empty values into
 * the KRA plugin mapping, then UNSETs the leftover keys.
 *
 * Usage:
 *   SURREAL_USER=... SURREAL_PASS=... node migrations/scripts/backfill-kra-unset-legacy-dish-fields.cjs
 *
 * Env:
 *   DRY_RUN=1 — log only
 */

const WS = require('ws');
const { Surreal, StringRecordId } = require('surrealdb');
if (typeof global.WebSocket === 'undefined') {
  global.WebSocket = WS;
}

const DB_URL = process.env.SURREAL_URL || 'ws://localhost:8000/rpc';
const DB_NS = process.env.SURREAL_NS || 'posr';
const DB_NAME = process.env.SURREAL_DB || 'posr';
const DB_USER = process.env.SURREAL_USER;
const DB_PASS = process.env.SURREAL_PASS;
if (!DB_USER || !DB_PASS) {
  console.error('ERROR: SURREAL_USER and SURREAL_PASS env vars are required.');
  process.exit(1);
}
const DRY_RUN = process.env.DRY_RUN === '1';

const PROVIDER_ID = 'provider:kra';
const CONFIG_KEY = `integration_provider_config:${PROVIDER_ID}`;
const PENDING_PREFIX = '__pending__:';
const LEGACY_FIELDS = ['kra_item_cls_cd', 'kra_tax_ty_cd'];

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const toId = (value) => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && typeof value.toString === 'function') {
    const asString = value.toString();
    if (asString && asString !== '[object Object]') return asString;
  }
  if (typeof value === 'object' && value.tb != null && value.id != null) {
    return `${value.tb}:${value.id}`;
  }
  return String(value);
};

const hasLegacyKey = (record) =>
  LEGACY_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(record || {}, field));

const leftoverWhere = `
  object::keys($this) CONTAINS 'kra_item_cls_cd'
  OR object::keys($this) CONTAINS 'kra_tax_ty_cd'
`;

(async () => {
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });
  console.log(`Connected ${DB_URL} ${DB_NS}/${DB_NAME} DRY_RUN=${DRY_RUN}`);

  const configRows = rows(
    await db.query(
      `SELECT values FROM setting WHERE key = $key AND is_global = true LIMIT 1`,
      { key: CONFIG_KEY }
    )
  );
  const values = configRows[0]?.values || {};
  const tin = String(values.tin || '').trim().toUpperCase();
  const bhfId = String(values.bhfId || '').trim();
  const tenantId = tin && bhfId ? `${tin}:${bhfId}` : '';

  const dishes = rows(
    await db.query(`SELECT * FROM menu_item WHERE ${leftoverWhere}`)
  ).filter(hasLegacyKey);

  console.log(`Dishes with leftover kra_* keys: ${dishes.length}; tenantId=${tenantId || '(none)'}`);

  let mapped = 0;
  let created = 0;
  let skippedEmpty = 0;
  let unset = 0;

  for (const dish of dishes) {
    const posrId = toId(dish.id);
    if (!posrId) continue;

    const itemClsCd = dish.kra_item_cls_cd != null ? String(dish.kra_item_cls_cd).trim() : '';
    const taxTyCd = dish.kra_tax_ty_cd != null
      ? String(dish.kra_tax_ty_cd).trim().toUpperCase()
      : '';

    if (itemClsCd || taxTyCd) {
      if (!tenantId) {
        console.warn(
          `KRA provider config missing tin/bhfId — dropping leftover values on ${posrId}`
        );
      } else {
        const existing = rows(
          await db.query(
            `SELECT * FROM integration_entity_mapping
             WHERE provider_id = $providerId AND tenant_id = $tenantId
               AND entity_type = 'item' AND posr_id = $posrId
             LIMIT 1`,
            { providerId: PROVIDER_ID, tenantId, posrId }
          )
        )[0];

        const externalId = existing?.external_id
          ? String(existing.external_id)
          : `${PENDING_PREFIX}${posrId}`;
        const registered =
          Boolean(existing?.external_id) &&
          !String(existing.external_id).startsWith(PENDING_PREFIX);
        const prevPayload =
          (existing && (existing.external_payload || existing.externalPayload)) || {};
        const externalPayload = {
          ...prevPayload,
          itemClsCd: itemClsCd || prevPayload.itemClsCd || null,
          taxTyCd: taxTyCd || prevPayload.taxTyCd || null,
          registered: registered || prevPayload.registered === true,
        };

        if (DRY_RUN) {
          console.log(existing ? 'would-update' : 'would-create', posrId, externalPayload);
          if (existing) mapped += 1;
          else created += 1;
        } else if (existing?.id) {
          await db.merge(toId(existing.id), {
            external_id: externalId,
            external_payload: externalPayload,
            updated_at: new Date().toISOString(),
          });
          mapped += 1;
        } else {
          await db.create('integration_entity_mapping', {
            provider_id: PROVIDER_ID,
            tenant_id: tenantId,
            entity_type: 'item',
            posr_id: posrId,
            external_id: externalId,
            external_payload: externalPayload,
            updated_at: new Date().toISOString(),
          });
          created += 1;
        }
      }
    } else {
      skippedEmpty += 1;
    }

    if (DRY_RUN) {
      console.log('would-unset', posrId);
      unset += 1;
      continue;
    }

    await db.query(
      `UPDATE $id UNSET kra_item_cls_cd, kra_tax_ty_cd`,
      { id: new StringRecordId(posrId) }
    );
    unset += 1;
  }

  const remaining = rows(
    await db.query(`SELECT id FROM menu_item WHERE ${leftoverWhere}`)
  );
  if (!DRY_RUN && remaining.length) {
    throw new Error(
      `Leftover kra_* keys remain on ${remaining.length} dish(es): ${
        remaining.map((row) => toId(row.id)).join(', ')
      }`
    );
  }

  console.log(JSON.stringify({
    dishes: dishes.length,
    mapped,
    created,
    skippedEmpty,
    unset,
    remaining: remaining.length,
    dryRun: DRY_RUN,
  }));
  await db.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
