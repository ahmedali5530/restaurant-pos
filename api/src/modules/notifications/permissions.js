'use strict';

const { getClient } = require('../../lib/surreal-client');

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  if (first && typeof first === 'object' && first.id) return [first];
  return [];
}

async function getUserModules(userId) {
  if (!userId) return [];
  const db = await getClient();
  const result = await db.query(
    `SELECT user_role.roles AS modules FROM ONLY type::record('user', $id) FETCH user_role`,
    { id: String(userId).includes(':') ? String(userId).split(':').pop() : String(userId) },
  );
  const row = Array.isArray(result) ? result[0] : result;
  const modules = row?.modules || row?.result?.modules || [];
  return Array.isArray(modules) ? modules.map(String) : [];
}

function hasModule(modules, needed) {
  if (modules.includes(needed) || modules.includes('admin')) return true;
  const parent = needed.split('.').slice(0, 2).join('.');
  return parent !== needed && modules.includes(parent);
}

async function sessionHasAnyModule(req, moduleNames) {
  const userId = req.posSession?.sub;
  if (!userId) {
    return !req.posSession;
  }
  const modules = await getUserModules(userId);
  return moduleNames.some((name) => hasModule(modules, name));
}

async function requireModule(req, res, moduleName) {
  const userId = req.posSession?.sub;
  if (!userId) {
    // Auth disabled in local setups — allow.
    if (!req.posSession) return true;
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return false;
  }
  const modules = await getUserModules(userId);
  if (!hasModule(modules, moduleName)) {
    res.status(403).json({ ok: false, error: 'Permission denied' });
    return false;
  }
  return true;
}

module.exports = { getUserModules, hasModule, requireModule, sessionHasAnyModule, rowsOf };
