'use strict';

/**
 * Maps URL parsing, short-link resolve, and delivery-area checks.
 *
 *   bun test src/modules/notifications/whatsapp.delivery-geo.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  coordsFromMapsUrl,
  resolveShortMapsUrl,
  pointInAreas,
  resolveDeliveryDrop,
  checkDeliveryDrop,
  addressQueries,
} = require('./whatsapp.delivery-geo');

const area = [{
  type: 'Polygon',
  coordinates: [[[74.3, 31.5], [74.4, 31.5], [74.4, 31.6], [74.3, 31.6], [74.3, 31.5]]],
}];

test('reads coordinates from Google and Apple Maps URLs', () => {
  assert.deepEqual(
    coordsFromMapsUrl('https://www.google.com/maps/@31.52,74.35,17z'),
    { lat: 31.52, lng: 74.35, url: 'https://www.google.com/maps/@31.52,74.35,17z' },
  );
  assert.deepEqual(
    coordsFromMapsUrl('https://maps.google.com/?q=31.52,74.35'),
    { lat: 31.52, lng: 74.35, url: 'https://maps.google.com/?q=31.52,74.35' },
  );
  assert.deepEqual(
    coordsFromMapsUrl('https://maps.apple.com/?ll=31.52,74.35'),
    { lat: 31.52, lng: 74.35, url: 'https://maps.apple.com/?ll=31.52,74.35' },
  );
  assert.deepEqual(
    coordsFromMapsUrl('https://www.google.com/maps/search/31.851490,+73.839621/data=!18m1!1e1'),
    { lat: 31.85149, lng: 73.839621, url: 'https://www.google.com/maps/search/31.851490,+73.839621/data=!18m1!1e1' },
  );
});

test('resolves a short maps link without following it onto a private host', async () => {
  const hops = [];
  const resolved = await resolveShortMapsUrl('https://maps.app.goo.gl/abc123', {
    assertPublicHttpsUrl: async (value) => {
      hops.push(value);
      if (/127\.0\.0\.1|localhost/.test(value)) throw new Error('private');
      return value;
    },
    fetch: async (url) => {
      if (url.includes('maps.app.goo.gl')) {
        return {
          status: 302,
          headers: { get: () => 'https://www.google.com/maps/@31.52,74.35,17z' },
        };
      }
      return { status: 200, headers: { get: () => '' } };
    },
  });
  assert.equal(resolved, 'https://www.google.com/maps/@31.52,74.35,17z');
  assert.deepEqual(hops, [
    'https://maps.app.goo.gl/abc123',
    'https://www.google.com/maps/@31.52,74.35,17z',
  ]);
});

test('checks a point against saved delivery polygons', () => {
  assert.equal(pointInAreas(31.52, 74.35, area), true);
  assert.equal(pointInAreas(24.86, 67.00, area), false);
});

test('reverse-geocodes a pin and rejects a drop outside map areas', async () => {
  const drop = await resolveDeliveryDrop(
    { text: '[location] 24.86, 67.00', location: { lat: 24.86, lng: 67.00 } },
    { reverseGeocode: async () => ({ lat: 24.86, lng: 67.00, address: 'Karachi' }) },
  );
  assert.equal(drop.address, 'Karachi');
  const checked = await checkDeliveryDrop(drop, { loadMapAreas: async () => area });
  assert.equal(checked.areasChecked, true);
  assert.equal(checked.inArea, false);
});

test('reads a Google Maps search URL that stores coordinates with a plus sign', async () => {
  const drop = await resolveDeliveryDrop(
    { text: 'https://www.google.com/maps/search/31.851490,+73.839621/data=!18m1!1e1' },
    { reverseGeocode: async () => null },
  );
  assert.equal(drop.lat, 31.85149);
  assert.equal(drop.lng, 73.839621);
});

test('decodes a short Plus Code address against the saved map center', async () => {
  const drop = await resolveDeliveryDrop(
    { text: 'Q488+48W, Sanatta Road, Saikham, Pakistan' },
    {
      loadMapCenter: async () => ({ lat: 31.512196, lng: 74.322242 }),
      reverseGeocode: async () => null,
      geocodeAddress: async () => {
        throw new Error('plus codes should not need geocoding');
      },
    },
  );
  assert.equal(Number(drop.lat.toFixed(3)), 31.765);
  assert.equal(Number(drop.lng.toFixed(3)), 74.116);
});

test('builds simpler map queries from a long street address', () => {
  const queries = addressQueries('D1 Commercial، NECHS Block D 1 Nespak Housing Scheme, Lahore, Pakistan');
  assert.equal(queries[0], 'D1 Commercial, NECHS Block D 1 Nespak Housing Scheme, Lahore, Pakistan');
  assert.equal(queries.some((query) => /nespak/i.test(query) && /d1/i.test(query) && /lahore/i.test(query)), true);
  assert.equal(queries.includes('Lahore, Pakistan'), false);
});

test('asks for a pin when a typed address cannot be geocoded', async () => {
  const drop = await resolveDeliveryDrop(
    { text: 'House 12 Street 4 Gulberg' },
    { geocodeAddress: async () => null },
  );
  assert.equal(drop.error, 'geocode_failed');
});
