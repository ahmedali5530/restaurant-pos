import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetPosStoreDatabaseForTests } from '@/infrastructure/pos-store/db.ts';
import { posStore } from '@/infrastructure/pos-store/pos-store.ts';
import {
  hasDeliveryLivePayload,
  ingestOpenRemoteOrders,
  ingestSnapshotKey,
} from './ingest-remote-order.ts';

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

describe('ingestSnapshotKey', () => {
  it('treats Surreal record links and Dexie store ids as the same snapshot', () => {
    const remote = ingestSnapshotKey(
      {
        id: { tb: 'order', id: 'wa1' },
        status: 'Pending',
        updated_at: '2027-01-01T10:00:00.000Z',
        tags: ['WhatsApp'],
        customer: { id: 'customer:c1', name: 'Ada' },
        delivery: { state: 'new', address: '1 Main' },
      },
      [{
        id: { tb: 'order_item', id: 'i1' },
        item: { tb: 'menu_item', id: 'd1' },
        quantity: 1,
        price: 5,
      }],
      [{
        id: { tb: 'order_item_kitchen', id: 'k1' },
        order_item: { tb: 'order_item', id: 'i1' },
        status: 'pending',
        activated_at: '2027-01-01T10:00:01.000Z',
        stage: { tb: 'workflow_stage', id: 's1' },
      }],
    );
    const local = ingestSnapshotKey(
      {
        id: 'order:wa1',
        status: 'Pending',
        updated_at: '2027-01-01T10:00:00.000Z',
        tags: ['WhatsApp'],
        customer: 'customer:c1',
        delivery: { state: 'new', address: '1 Main' },
      },
      [{
        id: 'order_item:i1',
        item: 'menu_item:d1',
        quantity: 1,
        price: 5,
      }],
      [{
        id: 'order_item_kitchen:k1',
        order_item: 'order_item:i1',
        status: 'pending',
        activated_at: '2027-01-01T10:00:01.000Z',
        stage: 'workflow_stage:s1',
      }],
    );
    expect(remote).toBe(local);
  });

  it('changes when a kitchen stage is bumped', () => {
    const order = { id: 'order:wa1', status: 'Pending', tags: ['WhatsApp'] };
    const items = [{ id: 'order_item:i1', item: 'menu_item:d1', quantity: 1, price: 5 }];
    const pending = ingestSnapshotKey(order, items, [{
      id: 'order_item_kitchen:k1',
      order_item: 'order_item:i1',
      status: 'pending',
    }]);
    const cooking = ingestSnapshotKey(order, items, [{
      id: 'order_item_kitchen:k1',
      order_item: 'order_item:i1',
      status: 'in_progress',
    }]);
    expect(pending).not.toBe(cooking);
  });
});

describe('ingestOpenRemoteOrders', () => {
  beforeEach(async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
  });

  it('projects an open WhatsApp ticket once and stays quiet on the next catch-up', async () => {
    const order = {
      id: 'order:wa1',
      status: 'Pending',
      invoice_number: 42,
      tags: ['WhatsApp'],
      created_at: '2027-01-01T10:00:00.000Z',
      updated_at: '2027-01-01T10:00:00.000Z',
      owner_terminal_id: 'remote',
      items: ['order_item:i1'],
    };
    const item = {
      id: 'order_item:i1',
      order: 'order:wa1',
      item: 'menu_item:d1',
      quantity: 1,
      price: 5,
      created_at: '2027-01-01T10:00:00.000Z',
    };
    const kitchen = {
      id: 'order_item_kitchen:k1',
      order_item: 'order_item:i1',
      kitchen: 'kitchen:k1',
      status: 'pending',
      created_at: '2027-01-01T10:00:00.000Z',
    };

    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id, created_at FROM order')) {
        return [[{ id: 'order:wa1', created_at: order.created_at }]];
      }
      if (sql.includes('FROM ONLY $id')) {
        return [order];
      }
      if (sql.includes('FROM order_item_kitchen')) {
        return [[kitchen]];
      }
      if (sql.includes('FROM order_item ')) {
        return [[item]];
      }
      return [[]];
    });

    await ingestOpenRemoteOrders({ query });
    const firstCount = query.mock.calls.length;
    expect(firstCount).toBeGreaterThan(0);

    const { getPosStoreDatabase } = await import('@/infrastructure/pos-store/db.ts');
    const stored = await getPosStoreDatabase().orders.get('order:wa1');
    expect(stored?.status).toBe('Pending');

    const beforeSecond = JSON.stringify({
      order: stored,
      items: await getPosStoreDatabase().orderItems.where('order').equals('order:wa1').toArray(),
      kitchen: await getPosStoreDatabase().orderItemKitchens.toArray(),
    });

    await ingestOpenRemoteOrders({ query });
    expect(query.mock.calls.length).toBeGreaterThan(firstCount);

    const after = JSON.stringify({
      order: await getPosStoreDatabase().orders.get('order:wa1'),
      items: await getPosStoreDatabase().orderItems.where('order').equals('order:wa1').toArray(),
      kitchen: await getPosStoreDatabase().orderItemKitchens.toArray(),
    });
    expect(after).toBe(beforeSecond);
  });
});
