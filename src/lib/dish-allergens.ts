export const KNOWN_ALLERGENS = [
  'gluten',
  'dairy',
  'eggs',
  'nuts',
  'peanuts',
  'soy',
  'fish',
  'shellfish',
  'sesame',
] as const;

export type KnownAllergen = typeof KNOWN_ALLERGENS[number];

export function normalizeAllergens(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : [];
  const seen = new Set<string>();
  const next: string[] = [];
  for (const item of raw) {
    const text = String(item || '').trim().toLowerCase();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    next.push(text);
  }
  return next;
}

export function splitAllergens(value: unknown): { known: string[]; extra: string } {
  const all = normalizeAllergens(value);
  const knownSet = new Set<string>(KNOWN_ALLERGENS);
  return {
    known: all.filter((item) => knownSet.has(item)),
    extra: all.filter((item) => !knownSet.has(item)).join(', '),
  };
}

export function joinAllergens(known: unknown, extra: unknown): string[] {
  const extras = String(extra || '')
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);
  return normalizeAllergens([...(Array.isArray(known) ? known : []), ...extras]);
}
