import { describe, expect, it } from 'vitest';
import { roleLooksLikeRider, userLooksLikeRider } from './list-riders.ts';

describe('list-riders matching', () => {
  it('matches canonical riders module and legacy Riders label', () => {
    expect(roleLooksLikeRider({ name: 'Courier', roles: ['riders'] })).toBe(true);
    expect(roleLooksLikeRider({ name: 'Courier', roles: ['Riders'] })).toBe(true);
    expect(roleLooksLikeRider({ name: 'Riders', roles: [] })).toBe(true);
    expect(roleLooksLikeRider({ name: 'Rider', roles: [] })).toBe(true);
    expect(roleLooksLikeRider({ name: 'Cashier', roles: ['menu', 'orders'] })).toBe(false);
  });

  it('resolves rider via linked role id', () => {
    const roles = new Map([
      ['user_role:r1', { id: 'user_role:r1', name: 'Bike', roles: ['riders'] }],
    ]);
    expect(userLooksLikeRider({ id: 'user:1', user_role: 'user_role:r1' }, roles)).toBe(true);
    expect(userLooksLikeRider({ id: 'user:2', user_role: 'user_role:other' }, roles)).toBe(false);
    expect(userLooksLikeRider({ id: 'user:3', roles: ['riders'] }, new Map())).toBe(true);
  });
});
