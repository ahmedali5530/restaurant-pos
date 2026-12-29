'use strict';

const fs = require('fs');
const { pipeline } = require('stream/promises');
const { Readable } = require('stream');
const { surrealHttpEndpoint } = require('./backup.helpers');

function surrealHttpConfig(env = process.env) {
  const user = env.SURREAL_USER;
  const pass = env.SURREAL_PASS;
  if (!user || !pass) {
    const err = new Error('SURREAL_USER and SURREAL_PASS must be set');
    err.status = 500;
    throw err;
  }
  return {
    endpoint: surrealHttpEndpoint(env),
    user,
    pass,
    namespace: env.SURREAL_NS || 'posr',
    database: env.SURREAL_DB || 'posr',
  };
}

function surrealAuthHeaders(cfg, extra = {}) {
  const token = Buffer.from(`${cfg.user}:${cfg.pass}`).toString('base64');
  return {
    Authorization: `Basic ${token}`,
    'Surreal-NS': cfg.namespace,
    'Surreal-DB': cfg.database,
    ...extra,
  };
}

async function readErrorBody(response) {
  const text = await response.text().catch(() => '');
  const trimmed = String(text || '').trim();
  if (!trimmed) return `HTTP ${response.status}`;
  try {
    const json = JSON.parse(trimmed);
    return String(json.description || json.information || json.error || json.message || trimmed);
  } catch {
    return trimmed.slice(0, 800);
  }
}

async function exportDatabaseHttp(filePath, env = process.env) {
  const cfg = surrealHttpConfig(env);
  const response = await fetch(`${cfg.endpoint}/export`, {
    method: 'GET',
    headers: surrealAuthHeaders(cfg, { Accept: 'application/octet-stream' }),
  });
  if (!response.ok) {
    const err = new Error(`Database export failed: ${await readErrorBody(response)}`);
    err.status = 500;
    throw err;
  }
  if (!response.body) {
    const err = new Error('Database export returned an empty body');
    err.status = 500;
    throw err;
  }
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(filePath));
}

async function importDatabaseHttp(filePath, env = process.env) {
  const cfg = surrealHttpConfig(env);
  const response = await fetch(`${cfg.endpoint}/import`, {
    method: 'POST',
    headers: surrealAuthHeaders(cfg, {
      Accept: 'application/json',
      'Content-Type': 'application/octet-stream',
    }),
    body: fs.createReadStream(filePath),
    duplex: 'half',
  });
  if (!response.ok) {
    const err = new Error(`Database import failed: ${await readErrorBody(response)}`);
    err.status = 500;
    throw err;
  }
}

module.exports = {
  surrealHttpConfig,
  surrealAuthHeaders,
  exportDatabaseHttp,
  importDatabaseHttp,
};
