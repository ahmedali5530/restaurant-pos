import { describe, expect, test } from 'bun:test';
import { joinAllergens, normalizeAllergens, splitAllergens } from './dish-allergens.ts';

describe('dish allergens', () => {
  test('normalizes, dedupes, and keeps custom tags', () => {
    expect(normalizeAllergens([' Dairy ', 'gluten', 'dairy', ''])).toEqual(['dairy', 'gluten']);
    expect(splitAllergens(['dairy', 'mustard'])).toEqual({ known: ['dairy'], extra: 'mustard' });
    expect(joinAllergens(['eggs'], 'mustard, soy')).toEqual(['eggs', 'mustard', 'soy']);
  });
});
