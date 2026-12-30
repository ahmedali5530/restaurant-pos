import { describe, expect, it } from 'vitest';
import { hasDeliveryLivePayload } from './ingest-remote-order.ts';

describe('hasDeliveryLivePayload', () => {
  it('detects delivery tickets and rejects empty shells', () => {
    expect(hasDeliveryLivePayload({ delivery: { address: '1 Main' } })).toBe(true);
    expect(hasDeliveryLivePayload({ delivery: [{ address: '1 Main' }] })).toBe(true);
    expect(hasDeliveryLivePayload({ delivery: {} })).toBe(false);
    expect(hasDeliveryLivePayload({ delivery: [] })).toBe(false);
    expect(hasDeliveryLivePayload({ delivery: null })).toBe(false);
    expect(hasDeliveryLivePayload({ delivery: 'NONE' })).toBe(false);
    expect(hasDeliveryLivePayload({})).toBe(false);
    expect(hasDeliveryLivePayload(null)).toBe(false);
  });
});
