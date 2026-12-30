import { describe, expect, it } from 'vitest';
import { getOrderFilteredItems } from '@/lib/order.ts';

describe('getOrderFilteredItems', () => {
  it('drops bare record-id strings so Orders cannot read item.item on a string', () => {
    const items = getOrderFilteredItems({
      items: [
        'order_item:a',
        { id: 'order_item:b', price: 5, quantity: 1, item: { name: 'Soup' } },
      ],
    } as any);
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('order_item:b');
  });

  it('wraps a single FETCH item record into an array', () => {
    const items = getOrderFilteredItems({
      items: { id: 'order_item:a', price: 5, quantity: 1, item: { name: 'Soup' } },
    } as any);
    expect(items).toHaveLength(1);
    expect(items[0].item.name).toBe('Soup');
  });
});
