import { describe, expect, it } from 'vitest';
import {
  canAccessOpenOrder,
  isDeliveryOpenOrder,
  isSharedOpenOrder,
} from './own-open-orders.guard.ts';

describe('own-open-orders delivery exemption', () => {
  it('treats delivery payloads as shared tickets', () => {
    expect(isDeliveryOpenOrder({ delivery: { state: 'accepted' } })).toBe(true);
    expect(isDeliveryOpenOrder({ delivery: {} })).toBe(false);
    expect(isDeliveryOpenOrder({ delivery: null })).toBe(false);
    expect(isDeliveryOpenOrder({})).toBe(false);
  });

  it('treats WhatsApp takeaway tickets as shared floor work', () => {
    expect(isSharedOpenOrder({
      tags: ['WhatsApp'],
      user: null,
    })).toBe(true);
    expect(isSharedOpenOrder({
      tags: ['Normal'],
      user: 'user:creator',
    })).toBe(false);
  });

  it('allows any user to access open delivery orders when own-only is on', () => {
    const order = {
      status: 'In Progress',
      user: 'user:creator',
      delivery: { state: 'accepted', address: '1 Main' },
    };
    expect(canAccessOpenOrder(order, 'user:other', true)).toBe(true);
    expect(canAccessOpenOrder(
      { status: 'In Progress', user: 'user:creator' },
      'user:other',
      true,
    )).toBe(false);
  });

  it('allows any user to settle an open WhatsApp takeaway ticket', () => {
    expect(canAccessOpenOrder(
      { status: 'In Progress', user: null, tags: ['WhatsApp'] },
      'user:cashier',
      true,
    )).toBe(true);
  });
});
