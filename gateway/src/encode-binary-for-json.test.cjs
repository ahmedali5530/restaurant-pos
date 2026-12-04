'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { RecordId, StringRecordId } = require('surrealdb');
const { encodeBinaryForJson } = require('./sync-service');

test('encodeBinaryForJson preserves Surreal RecordId (including RecordId$1)', () => {
  const id = new RecordId('floor', 'A');
  assert.notEqual(id.constructor.name, 'RecordId');

  const encoded = encodeBinaryForJson({
    id,
    floor: new RecordId('floor', 'B'),
    name: 'Main',
  });

  assert.equal(JSON.stringify(encoded.id), '"floor:A"');
  assert.equal(JSON.stringify(encoded.floor), '"floor:B"');
  assert.equal(String(encoded.id), 'floor:A');
  assert.equal(encoded.name, 'Main');
});

test('encodeBinaryForJson preserves StringRecordId and Date', () => {
  const when = new Date('2026-12-03T12:00:00.000Z');
  const encoded = encodeBinaryForJson({
    id: new StringRecordId('floor_table:t1'),
    deleted_at: when,
  });

  assert.equal(JSON.stringify(encoded.id), '"floor_table:t1"');
  assert.equal(JSON.stringify(encoded.deleted_at), '"2026-12-03T12:00:00.000Z"');
});

test('encodeBinaryForJson still base64-encodes binary leaves', () => {
  const bytes = Uint8Array.from([1, 2, 3, 4]);
  const encoded = encodeBinaryForJson({
    id: new RecordId('document', 'img'),
    content: bytes,
  });

  assert.equal(JSON.stringify(encoded.id), '"document:img"');
  assert.equal(encoded.content, Buffer.from(bytes).toString('base64'));
});

test('encodeBinaryForJson does not collapse distinct records under JSON.stringify', () => {
  const records = [
    { id: new RecordId('floor', 'one'), name: 'One' },
    { id: new RecordId('floor', 'two'), name: 'Two' },
    { id: new RecordId('floor', 'three'), name: 'Three' },
  ].map((record) => encodeBinaryForJson(record));

  const asJson = JSON.parse(JSON.stringify(records));
  const keys = asJson.map((row) => String(row.id));
  assert.deepEqual(keys, ['floor:one', 'floor:two', 'floor:three']);
});
