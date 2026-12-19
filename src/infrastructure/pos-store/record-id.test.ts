import { describe, expect, it } from 'vitest';
import { isRecordLink, toStoreId } from './record-id.ts';

describe('toStoreId', () => {
  it('keeps prefixed strings', () => {
    expect(toStoreId('menu_item:abc')).toBe('menu_item:abc');
  });

  it('prefixes bare strings when the table is known', () => {
    expect(toStoreId('abc', 'menu_item')).toBe('menu_item:abc');
  });

  it('reads Surreal RecordId tb + id instead of the bare id', () => {
    const recordId = {
      tb: 'menu_item',
      id: 'jxbeaxcp2joy3frkupti',
      toString() {
        return 'menu_item:jxbeaxcp2joy3frkupti';
      },
    };
    expect(toStoreId(recordId)).toBe('menu_item:jxbeaxcp2joy3frkupti');
    expect(toStoreId({ id: recordId })).toBe('menu_item:jxbeaxcp2joy3frkupti');
  });

  it('does not treat FETCH documents as links', () => {
    expect(isRecordLink({ id: 'menu_item:abc', name: 'Soup', price: 5 })).toBe(false);
    expect(isRecordLink({ tb: 'menu_item', id: 'abc' })).toBe(true);
    expect(isRecordLink({ id: 'menu_item:abc' })).toBe(true);
  });
});
