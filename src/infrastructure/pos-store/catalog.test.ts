import { describe, expect, it } from 'vitest';
import {
  getOpenOrdersHydrated,
  loadHydratedCatalog,
  upsertCatalogRecords,
} from '@/infrastructure/pos-store/catalog.ts';
import {
  projectSnapshotOrder,
  projectSnapshotRecords,
} from '@/infrastructure/pos-store/projection.ts';
import { resetPosStoreDatabaseForTests } from '@/infrastructure/pos-store/db.ts';
import { posStore } from '@/infrastructure/pos-store/pos-store.ts';
import { getOrderSettlementFigures } from '@/lib/order.ts';

describe('open order hydration', () => {
  it('joins items, dishes, taxes, user, table and order type into the FETCH shape', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    await upsertCatalogRecords('user', [{ id: 'user:u1', first_name: 'Ada', last_name: 'L' }]);
    await upsertCatalogRecords('tax', [{ id: 'tax:t1', name: 'VAT', rate: 10 }]);
    await upsertCatalogRecords('floor', [{ id: 'floor:f1', name: 'Main' }]);
    await upsertCatalogRecords('floor_table', [
      { id: 'floor_table:t1', name: 'T', number: '1', floor: 'floor:f1' },
    ]);
    await upsertCatalogRecords('order_type', [{ id: 'order_type:o1', name: 'Dine in' }]);
    await upsertCatalogRecords('menu_item', [
      { id: 'menu_item:d1', name: 'Soup', price: 5, tax: 'tax:t1', taxes: ['tax:t1'] },
    ]);

    const { order } = await posStore.createOrderWithItems({
      invoiceNumber: 7,
      floorId: 'floor:f1',
      tableId: 'floor_table:t1',
      orderTypeId: 'order_type:o1',
      userId: 'user:u1',
      items: [
        { dishId: 'menu_item:d1', price: 5, quantity: 2, taxes: ['tax:t1'], seat: 'seatA' },
        { dishId: 'menu_item:d1', price: 5, quantity: 1 },
      ],
    });

    const [hydrated] = await getOpenOrdersHydrated();
    expect(String(hydrated.id)).toBe(order.id);
    expect(hydrated.user.first_name).toBe('Ada');
    expect(hydrated.table.name).toBe('T');
    expect(hydrated.table.floor.name).toBe('Main');
    expect(hydrated.order_type.name).toBe('Dine in');
    expect(hydrated.items).toHaveLength(2);
    expect(hydrated.items[0].item.name).toBe('Soup');
    expect(hydrated.items[0].taxes[0].name).toBe('VAT');
    expect(hydrated.items[0].seat).toBe('seatA');
    // Unseated lines must be `undefined` so the cart's `item.seat === state.seat` matches.
    expect(hydrated.items[1].seat).toBeUndefined();
    expect('seat' in hydrated.items[1] && hydrated.items[1].seat === null).toBe(false);
    expect(hydrated.items.map((item: any) => item.position)).toEqual([0, 1]);
    expect(hydrated.payments).toEqual([]);
    expect(hydrated.owner_terminal_id).toBe(order.owner_terminal_id);
    expect(getOrderSettlementFigures(hydrated as any).itemsTotal).toBe(15);
  });
});

describe('catalog hydration', () => {
  it('joins workflows onto dishes without FETCH', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('kitchen', [{ id: 'kitchen:k1', name: 'Hot' }]);
    await upsertCatalogRecords('workflow', [{ id: 'workflow:w1', name: 'Default' }]);
    await upsertCatalogRecords('workflow_stage', [
      {
        id: 'workflow_stage:s1',
        workflow: 'workflow:w1',
        kitchen: 'kitchen:k1',
        sequence: 1,
        name: 'Cook',
        is_terminal: true,
      },
    ]);
    await upsertCatalogRecords('menu_item', [
      { id: 'menu_item:d1', name: 'Soup', workflow: 'workflow:w1', price: 5 },
    ]);

    const catalog = await loadHydratedCatalog();
    expect(catalog.dishes[0].workflow.stages[0].kitchen.name).toBe('Hot');
  });

  it('joins floor onto tables without FETCH', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('floor', [{ id: 'floor:f1', name: 'Main' }]);
    await upsertCatalogRecords('floor_table', [
      { id: 'floor_table:t1', name: 'T1', number: '1', floor: 'floor:f1' },
    ]);

    const catalog = await loadHydratedCatalog();
    expect(catalog.tables[0].floor.id).toBe('floor:f1');
    expect(catalog.tables[0].floor.name).toBe('Main');
  });

  it('sorts floors, dishes, categories, order types and tables by priority then name', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('floor', [
      { id: 'floor:c', name: 'C', priority: 3 },
      { id: 'floor:a', name: 'A', priority: 1 },
      { id: 'floor:b', name: 'B', priority: 2 },
    ]);
    await upsertCatalogRecords('category', [
      { id: 'category:c', name: 'C', priority: 3 },
      { id: 'category:a', name: 'A', priority: 1 },
      { id: 'category:b', name: 'B', priority: 2 },
    ]);
    await upsertCatalogRecords('order_type', [
      { id: 'order_type:c', name: 'C', priority: 3 },
      { id: 'order_type:a', name: 'A', priority: 1 },
      { id: 'order_type:b', name: 'B', priority: 2 },
    ]);
    await upsertCatalogRecords('menu_item', [
      { id: 'menu_item:c', name: 'C', price: 3, priority: 3 },
      { id: 'menu_item:a', name: 'A', price: 1, priority: 1 },
      { id: 'menu_item:b', name: 'B', price: 2, priority: 2 },
    ]);
    await upsertCatalogRecords('floor_table', [
      { id: 'floor_table:c', name: 'C', number: '3', floor: 'floor:a', priority: 3 },
      { id: 'floor_table:a', name: 'A', number: '1', floor: 'floor:a', priority: 1 },
      { id: 'floor_table:b', name: 'B', number: '2', floor: 'floor:a', priority: 2 },
    ]);

    const catalog = await loadHydratedCatalog();
    expect(catalog.floors.map((row: any) => row.name)).toEqual(['A', 'B', 'C']);
    expect(catalog.dishes.map((row: any) => row.name)).toEqual(['A', 'B', 'C']);
    expect(catalog.categories.map((row: any) => row.name)).toEqual(['A', 'B', 'C']);
    expect(catalog.order_types.map((row: any) => row.name)).toEqual(['A', 'B', 'C']);
    expect(catalog.tables.map((row: any) => row.name)).toEqual(['A', 'B', 'C']);
  });

  it('hydrates payment types, extras, discounts, settings and redacts users', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('tax', [{ id: 'tax:vat', name: 'VAT', rate: 10, priority: 1 }]);
    await upsertCatalogRecords('payment_type', [
      { id: 'payment_type:cash', name: 'Cash', tax: 'tax:vat', priority: 1 },
      { id: 'payment_type:gone', name: 'Gone', deleted_at: '2026-01-01T00:00:00.000Z' },
    ]);
    await upsertCatalogRecords('order_type', [{ id: 'order_type:dine', name: 'Dine' }]);
    await upsertCatalogRecords('floor_table', [
      {
        id: 'floor_table:t1',
        name: 'T1',
        payment_types: ['payment_type:cash'],
      },
    ]);
    await upsertCatalogRecords('extra', [
      {
        id: 'extra:svc',
        name: 'Service',
        value: 2,
        apply_to_all: true,
        payment_types: ['payment_type:cash'],
        order_types: ['order_type:dine'],
        tables: ['floor_table:t1'],
      },
    ]);
    await upsertCatalogRecords('discount', [
      { id: 'discount:d1', name: 'Happy hour', is_active: true, priority: 2 },
      { id: 'discount:off', name: 'Off', is_active: false },
    ]);
    await upsertCatalogRecords('setting', [
      { id: 'setting:sc', key: 'service_charges', is_global: true, values: { value: 5, type: 'percent' } },
    ]);
    await upsertCatalogRecords('user', [
      { id: 'user:u1', first_name: 'Ada', last_name: 'L', password: 'secret', pin: '1234' },
    ]);
    await upsertCatalogRecords('coupon', [
      { id: 'coupon:c1', code: 'SAVE10', is_active: true },
    ]);

    const catalog = await loadHydratedCatalog();
    expect(catalog.payment_types).toHaveLength(1);
    expect(catalog.payment_types[0].tax.name).toBe('VAT');
    expect(catalog.tables[0].payment_types[0].tax.name).toBe('VAT');
    expect(catalog.extras[0].payment_types[0].id).toBe('payment_type:cash');
    expect(catalog.discounts.map((d: any) => d.id)).toEqual(['discount:d1']);
    expect(catalog.settings[0].key).toBe('service_charges');
    expect(catalog.users[0].password).toBeUndefined();
    expect(catalog.users[0].pin).toBeUndefined();
    expect(catalog.coupons[0].code).toBe('SAVE10');
  });

  it('hides Remote payment types when the gateway is disabled or unconfigured', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('payment_type', [
      { id: 'payment_type:cash', name: 'Cash', type: 'Cash', priority: 1 },
      { id: 'payment_type:mpesa', name: 'M-pesa', type: 'Remote', gateway: 'mpesa', priority: 2 },
      { id: 'payment_type:telebirr', name: 'Telebirr', type: 'Remote', gateway: 'telebirr', priority: 3 },
    ]);
    await upsertCatalogRecords('setting', [
      {
        id: 'setting:gateways',
        key: 'payment_gateway_status',
        is_global: true,
        values: {
          mpesa: { enabled: true, configured: true, mode: 'sandbox' },
          telebirr: { enabled: false, configured: true, mode: 'sandbox' },
        },
      },
    ]);

    const catalog = await loadHydratedCatalog();
    expect(catalog.payment_types.map((row: any) => row.id)).toEqual([
      'payment_type:cash',
      'payment_type:mpesa',
    ]);
  });

  it('projects only Settings→Menus selections into menus (empty = full catalog mode)', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('menu_item', [
      { id: 'menu_item:d1', name: 'Soup', price: 5 },
      { id: 'menu_item:d2', name: 'Salad', price: 4 },
    ]);
    await upsertCatalogRecords('menu_menu_item', [
      { id: 'menu_menu_item:m1i1', menu_item: 'menu_item:d1', active: true },
    ]);
    await upsertCatalogRecords('menu', [
      {
        id: 'menu:lunch',
        name: 'Lunch',
        active: true,
        items: ['menu_menu_item:m1i1'],
      },
      {
        id: 'menu:dinner',
        name: 'Dinner',
        active: true,
        items: [],
      },
    ]);

    // No setting → menus must be [] (FOH shows full categories/dishes).
    let catalog = await loadHydratedCatalog();
    expect(catalog.menus).toEqual([]);
    expect(catalog.dishes).toHaveLength(2);

    await upsertCatalogRecords('setting', [
      {
        id: 'setting:menus',
        key: 'menus',
        is_global: true,
        values: ['menu:lunch'],
      },
    ]);
    catalog = await loadHydratedCatalog();
    expect(catalog.menus).toHaveLength(1);
    expect(catalog.menus[0].id).toBe('menu:lunch');
    expect(catalog.menus[0].items[0].menu_item.name).toBe('Soup');
  });

  it('hydrates dish modifier groups and modifier dishes without FETCH', async () => {
    resetPosStoreDatabaseForTests();
    await upsertCatalogRecords('menu_item', [
      { id: 'menu_item:pizza', name: 'Pizza' },
      { id: 'menu_item:cheese', name: 'Extra cheese' },
    ]);
    await upsertCatalogRecords('modifier_group', [
      {
        id: 'modifier_group:toppings',
        name: 'Toppings',
        priority: 1,
        modifiers: ['modifier:cheese'],
      },
      { id: 'modifier_group:nested', name: 'Nested', priority: 2, modifiers: [] },
    ]);
    await upsertCatalogRecords('modifier', [
      {
        id: 'modifier:cheese',
        modifier: 'menu_item:cheese',
        price: 2,
        allowed_next_groups: ['modifier_group:nested'],
      },
    ]);
    await upsertCatalogRecords('menu_item_modifier_group', [
      {
        id: 'menu_item_modifier_group:pizza-toppings',
        in: 'menu_item:pizza',
        out: 'modifier_group:toppings',
        priority: 1,
        has_required_modifiers: true,
        required_modifiers: 1,
        should_auto_open: true,
      },
    ]);

    const catalog = await loadHydratedCatalog();
    const edge = catalog.groups_dishes[0];
    const modifier = edge.out.modifiers[0];

    expect(edge.in).toMatchObject({ id: 'menu_item:pizza', name: 'Pizza' });
    expect(edge.out).toMatchObject({ id: 'modifier_group:toppings', name: 'Toppings' });
    expect(edge).toMatchObject({
      has_required_modifiers: true,
      required_modifiers: 1,
      should_auto_open: true,
    });
    expect(modifier.modifier).toMatchObject({
      id: 'menu_item:cheese',
      name: 'Extra cheese',
    });
    expect(modifier.allowed_next_groups[0]).toMatchObject({
      id: 'modifier_group:nested',
      name: 'Nested',
    });
  });
});

describe('order item link reconcile', () => {
  it('drops orphan order.items refs and strips pending MERGE data.items', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const { order, items } = await posStore.createOrderWithItems({
      invoiceNumber: 1,
      items: [{ dishId: 'menu_item:d1', price: 5, quantity: 1 }],
    });

    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    const orphan = 'order_item:missing';
    await db.orders.put({
      ...((await db.orders.get(order.id))!),
      items: [...order.items, orphan],
    });

    await posStore.addItemsToOrder(order.id, [
      { dishId: 'menu_item:d1', price: 3, quantity: 1 },
    ]);

    const after = await db.orders.get(order.id);
    expect(after?.items).not.toContain(orphan);

    const pending = await posStore.getPendingOutbox();
    for (const row of pending) {
      if (row.operation?.operationType === 'MERGE_RECORD') {
        expect(row.operation.payload?.data?.items).toBeUndefined();
      }
    }

    expect(after?.items).toContain(items[0].id);
  });

  it('keeps order_void items and restores them after they were stripped', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const { order, items } = await posStore.createOrderWithItems({
      invoiceNumber: 3,
      items: [{ dishId: 'menu_item:d1', price: 5, quantity: 1 }],
    });
    const result = await posStore.voidOrderItems({
      orderId: order.id,
      lines: [{ itemId: items[0].id, quantity: 1 }],
      reason: 'Spill',
      userId: 'user:u1',
    });
    const voidId = result.voids[0].id;

    await posStore.reconcileOrderItemLinks();

    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    const pending = await posStore.getPendingOutbox();
    const voidOp = pending
      .map((row) => row.operation)
      .find((op) => op?.payload?.table === 'order_void');
    expect(voidOp?.payload.data.items).toEqual([items[0].id]);

    const stored = await db.domainOperations.get(voidOp!.operationId);
    await db.domainOperations.put({
      ...stored!,
      payload: {
        ...stored!.payload,
        data: { ...stored!.payload.data, items: undefined },
      },
    });

    await posStore.reconcileOrderItemLinks();
    const restored = await db.domainOperations.get(voidOp!.operationId);
    expect(restored?.payload.data.items).toEqual([items[0].id]);
    expect((await db.orderVoids.get(voidId))?.items).toEqual([items[0].id]);
  });

  it('does not create a ghost order from a sparse MERGE on a missing id', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();

    await posStore.applyRemoteOrderProjection({
      order: {
        id: 'order:ghost-shell',
        order_type: 'order_type:o1',
        updated_at: new Date().toISOString(),
      },
    });

    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    expect(await db.orders.get('order:ghost-shell')).toBeUndefined();
  });

  it('prunes settled orders older than one day and keeps open checks', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const recent = new Date().toISOString();

    await db.orders.bulkPut([
      {
        id: 'order:old-paid',
        status: 'Paid',
        order_type: 'order_type:o1',
        items: [],
        created_at: twoDaysAgo,
        server_version: 1,
      },
      {
        id: 'order:open',
        status: 'In Progress',
        order_type: 'order_type:o1',
        items: [],
        created_at: twoDaysAgo,
        owner_terminal_id: 'terminal-x',
        owner_heartbeat_at: recent,
        server_version: 1,
      },
      {
        id: 'order:recent-paid',
        status: 'Paid',
        order_type: 'order_type:o1',
        items: [],
        created_at: recent,
        server_version: 1,
      },
    ] as any[]);
    await db.orderPayments.put({
      id: 'order_payment:p1',
      order: 'order:old-paid',
      amount: 10,
      created_at: twoDaysAgo,
    } as any);

    const removed = await posStore.pruneStaleOperationalOrders();
    expect(removed).toBe(1);
    expect(await db.orders.get('order:old-paid')).toBeUndefined();
    expect(await db.orderPayments.get('order_payment:p1')).toBeUndefined();
    expect(await db.orders.get('order:open')).toBeDefined();
    expect(await db.orders.get('order:recent-paid')).toBeDefined();
  });

  it('prunes empty open shells without invoice, owner, or items', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();

    await db.orders.put({
      id: 'order:rb5e1f77333ac439196dc0c25dc155763',
      status: 'In Progress',
      order_type: 'order_type:o1',
      items: [],
      created_at: new Date().toISOString(),
      server_version: 1,
    } as any);

    const removed = await posStore.pruneGhostOperationalOrders();
    expect(removed).toBe(1);
    expect(await db.orders.get('order:rb5e1f77333ac439196dc0c25dc155763')).toBeUndefined();
  });

  it('keeps pending local creates waiting for a gateway invoice', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();

    await db.orders.put({
      id: 'order:pending-invoice',
      status: 'In Progress',
      order_type: 'order_type:o1',
      items: [],
      created_at: new Date().toISOString(),
      owner_terminal_id: 'terminal-x',
      owner_heartbeat_at: new Date().toISOString(),
    } as any);

    const removed = await posStore.pruneGhostOperationalOrders();
    expect(removed).toBe(0);
    expect(await db.orders.get('order:pending-invoice')).toBeDefined();
  });

  it('does not wipe items when applying a sparse MERGE projection', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const { order, items } = await posStore.createOrderWithItems({
      invoiceNumber: 2,
      items: [{ dishId: 'menu_item:d1', price: 5, quantity: 1 }],
    });
    const added = await posStore.addItemsToOrder(order.id, [
      { dishId: 'menu_item:d1', price: 4, quantity: 1 },
    ]);

    // Simulate pull of append-only MERGE event (no data.items — only timestamps).
    await posStore.applyRemoteOrderProjection({
      order: {
        id: order.id,
        updated_at: new Date().toISOString(),
        owner_heartbeat_at: new Date().toISOString(),
      },
      items: added.items,
    });

    const after = await (await import('@/infrastructure/pos-store/db.ts'))
      .getPosStoreDatabase()
      .orders.get(order.id);
    expect(after?.items).toEqual(
      expect.arrayContaining([items[0].id, added.items[0].id]),
    );
    expect(after?.owner_terminal_id).toBe(order.owner_terminal_id);
  });

  it('imports a Surreal-only split child so append can run', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();

    const remoteOrder = {
      id: 'order:splitchild',
      status: 'In Progress',
      invoice_number: 99,
      covers: 1,
      floor: 'floor:f1',
      table: 'floor_table:t1',
      order_type: 'order_type:o1',
      user: 'user:u1',
      items: [
        {
          id: 'order_item:moved1',
          item: 'menu_item:d1',
          price: 10,
          quantity: 1,
          position: 0,
          level: 0,
          created_at: new Date().toISOString(),
        },
      ],
      created_at: new Date().toISOString(),
    };

    await posStore.ensureLocalOrder({ order: remoteOrder });
    const { order, items } = await posStore.addItemsToOrder(
      'order:splitchild',
      [{ dishId: 'menu_item:d1', price: 4, quantity: 1 }],
      { seed: { order: remoteOrder } },
    );
    expect(order.items.length).toBe(2);
    expect(items).toHaveLength(1);
  });

  it('joins dishes when Dexie kept a bare menu item id', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    await upsertCatalogRecords('user', [{ id: 'user:u1', first_name: 'Ada', last_name: 'L' }]);
    await upsertCatalogRecords('menu_item', [{ id: 'menu_item:d1', name: 'Soup', price: 5 }]);
    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    await db.orders.put({
      id: 'order:bare',
      status: 'In Progress',
      invoice_number: 3,
      items: ['order_item:bare1'],
      user: 'u1',
      created_at: new Date().toISOString(),
      owner_terminal_id: 'terminal-test',
      owner_heartbeat_at: new Date().toISOString(),
      server_version: 1,
    });
    await db.orderItems.put({
      id: 'order_item:bare1',
      order: 'order:bare',
      item: 'd1',
      price: 5,
      quantity: 1,
      position: 0,
      level: 0,
      created_at: new Date().toISOString(),
    });

    const [hydrated] = await getOpenOrdersHydrated();
    expect(hydrated.items[0].item.name).toBe('Soup');
    expect(hydrated.user.first_name).toBe('Ada');
  });

  it('hydrates a line whose dish link is missing without throwing', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    await upsertCatalogRecords('user', [{ id: 'user:u1', first_name: 'Ada', last_name: 'L' }]);
    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    await db.orders.put({
      id: 'order:nodish',
      status: 'In Progress',
      invoice_number: 8,
      items: ['order_item:nodish1'],
      user: 'u1',
      created_at: new Date().toISOString(),
      owner_terminal_id: 'terminal-test',
      owner_heartbeat_at: new Date().toISOString(),
      server_version: 1,
    });
    await db.orderItems.put({
      id: 'order_item:nodish1',
      order: 'order:nodish',
      price: 5,
      quantity: 1,
      position: 0,
      level: 0,
      created_at: new Date().toISOString(),
    } as any);

    const [hydrated] = await getOpenOrdersHydrated();
    expect(hydrated.items).toHaveLength(1);
    expect(hydrated.items[0].item).toBeUndefined();
  });

  it('keeps table:id links when projecting Surreal RecordId objects', async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    const recordId = (tb: string, id: string) => ({
      tb,
      id,
      toString() {
        return `${tb}:${id}`;
      },
    });

    await projectSnapshotOrder({
      id: recordId('order', 'rid1'),
      status: 'In Progress',
      invoice_number: 4,
      floor: recordId('floor', 'f1'),
      table: recordId('floor_table', 't1'),
      order_type: recordId('order_type', 'o1'),
      user: recordId('user', 'u1'),
      items: [recordId('order_item', 'i1')],
      created_at: new Date().toISOString(),
      owner_terminal_id: 'terminal-remote',
      owner_heartbeat_at: new Date().toISOString(),
      server_version: 1,
    });
    await projectSnapshotRecords('order_item', [{
      id: recordId('order_item', 'i1'),
      order: recordId('order', 'rid1'),
      item: recordId('menu_item', 'd1'),
      category_id: recordId('category', 'c1'),
      created_by: recordId('user', 'u1'),
      price: 5,
      quantity: 1,
      position: 0,
      level: 0,
      created_at: new Date().toISOString(),
    }]);

    const db = (await import('@/infrastructure/pos-store/db.ts')).getPosStoreDatabase();
    const order = await db.orders.get('order:rid1');
    const item = await db.orderItems.get('order_item:i1');
    expect(order?.user).toBe('user:u1');
    expect(order?.floor).toBe('floor:f1');
    expect(order?.table).toBe('floor_table:t1');
    expect(order?.items).toEqual(['order_item:i1']);
    expect(item?.item).toBe('menu_item:d1');
    expect(item?.category_id).toBe('category:c1');
    expect(item?.created_by).toBe('user:u1');
  });
});
