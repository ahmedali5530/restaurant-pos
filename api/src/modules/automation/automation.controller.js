'use strict';

const { getClient } = require('../../lib/surreal-client');
const { requireModule, rowsOf } = require('../notifications/permissions');
const { recordId } = require('./helpers');
const { deliverRule } = require('./delivery');
const { evaluateLiveRule } = require('./live-ops');

async function loadRule(id) {
  const db = await getClient();
  const token = String(id || '').trim();
  if (!token) return null;
  const raw = token.includes(':') ? token.split(':').slice(1).join(':') : token;
  const rows = rowsOf(await db.query(
    `SELECT * FROM automation_rule WHERE id = type::record('automation_rule', $raw) LIMIT 1`,
    { raw },
  ));
  const row = rows[0];
  if (!row?.id || row.deleted_at) return null;
  return row;
}

async function runRule(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'admin.automation_rules.run'))) return;
    const rule = await loadRule(req.params.id);
    if (!rule) {
      return res.status(404).json({ ok: false, error: 'Rule not found' });
    }
    if (String(rule.trigger_type || '') === 'live') {
      const finding = await evaluateLiveRule(rule);
      if (!finding) {
        return res.json({
          ok: true,
          delivered: 0,
          skipped: 0,
          id: recordId(rule.id),
        });
      }
      const result = await deliverRule(rule, { live: finding });
      return res.json({
        ok: true,
        delivered: result.delivered,
        skipped: result.skipped,
        id: recordId(rule.id),
      });
    }
    const result = await deliverRule(rule);
    res.json({
      ok: true,
      delivered: result.delivered,
      skipped: result.skipped,
      id: recordId(rule.id),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { runRule };
