import {describe, expect, it} from 'vitest';
import {usesOnScreenKeyboard} from '@/lib/on-screen-keyboard.ts';

describe('usesOnScreenKeyboard', () => {
  it('allows the keyboard on menu, quick order, orders, and kitchen', () => {
    expect(usesOnScreenKeyboard('/menu')).toBe(true);
    expect(usesOnScreenKeyboard('/quick')).toBe(true);
    expect(usesOnScreenKeyboard('/orders')).toBe(true);
    expect(usesOnScreenKeyboard('/kitchen')).toBe(true);
    expect(usesOnScreenKeyboard('/orders/')).toBe(true);
  });

  it('keeps back-office screens on the physical keyboard', () => {
    expect(usesOnScreenKeyboard('/loyalty/whatsapp')).toBe(false);
    expect(usesOnScreenKeyboard('/loyalty/customers')).toBe(false);
    expect(usesOnScreenKeyboard('/admin/users')).toBe(false);
    expect(usesOnScreenKeyboard('/inventory/items')).toBe(false);
    expect(usesOnScreenKeyboard('/closing')).toBe(false);
    expect(usesOnScreenKeyboard('/')).toBe(false);
  });
});
