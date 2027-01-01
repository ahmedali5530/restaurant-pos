import {
  ACCOUNTS,
  ADMIN,
  DELIVERY,
  HR,
  INTEGRATIONS,
  INVENTORY,
  LOYALTY,
} from '@/routes/posr.ts';

const CHROME_COLOR_VARS = ['--primary', '--info', '--warning', '--success', '--surface'] as const;

const SECTION_INDEX_PATHS = new Set([
  DELIVERY,
  INVENTORY,
  ADMIN,
  ACCOUNTS,
  HR,
  INTEGRATIONS,
  LOYALTY,
]);

export type NavChromeRandom = () => number;

let chromeIndex = 0;
let lastPath = '';
let lastImagesKey = '';
let lastGradient = '';
let lastSlideKey = '';
let lastSlideValue = '';

export function normalizeNavChromeImage(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const raw = value.trim();
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:') return url.toString();
    if (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
      return url.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function navChromeImagesOf(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const images: string[] = [];
  for (const value of values) {
    const image = normalizeNavChromeImage(value);
    if (image && !images.includes(image)) images.push(image);
  }
  return images;
}

export function navChromeScreenPath(pathname: string): string {
  const path = pathname.split('?')[0]?.split('#')[0] ?? '';
  return path.replace(/\/+$/, '') || '/';
}

export function isNavChromeSectionIndex(pathname: string): boolean {
  return SECTION_INDEX_PATHS.has(navChromeScreenPath(pathname));
}

const sectionBaseOf = (pathname: string) => {
  const path = navChromeScreenPath(pathname);
  for (const base of SECTION_INDEX_PATHS) {
    if (path === base || path.startsWith(`${base}/`)) return base;
  }
  return null;
};

export function isNavChromeSectionArrival(from: string, to: string) {
  const start = navChromeScreenPath(from);
  const end = navChromeScreenPath(to);
  const base = sectionBaseOf(start);
  return Boolean(base && start === base && sectionBaseOf(end) === base && end !== start);
}

const readCssChannels = (name: string) => {
  if (typeof document === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
};

const pick = <T,>(items: T[], random: NavChromeRandom) => items[Math.floor(random() * items.length) % items.length];

export function generateNavChromeGradient(
  random: NavChromeRandom = Math.random,
  readChannels: (name: string) => string = readCssChannels,
): string {
  const colors = CHROME_COLOR_VARS
    .map((name) => readChannels(name))
    .filter(Boolean);
  const primary = readChannels('--primary') || colors[0] || '0 70 254';
  const pool = colors.length ? [...colors] : [primary];
  if (!pool.includes(primary)) pool.unshift(primary);

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const stops = [primary, ...pool.filter((color) => color !== primary)].slice(0, 3 + Math.floor(random() * 2));
  while (stops.length < 3) stops.push(pick(pool, random));

  const angle = 120 + Math.floor(random() * 80);
  const parts = stops.map((channels, index) => {
    const alpha = (0.42 + random() * 0.28).toFixed(2);
    const position = Math.round((index / Math.max(1, stops.length - 1)) * 100);
    return `rgb(${channels} / ${alpha}) ${position}%`;
  });
  return `linear-gradient(${angle}deg, ${parts.join(', ')})`;
}

const cssImageValue = (image: string) => `url(${JSON.stringify(image)})`;

export function navChromeBackgroundValue(
  images: string[],
  index: number,
  random: NavChromeRandom = Math.random,
  readChannels?: (name: string) => string,
): string {
  const slides = ['gradient', ...navChromeImagesOf(images)];
  const slide = slides[((index % slides.length) + slides.length) % slides.length];
  if (slide === 'gradient') {
    lastGradient = generateNavChromeGradient(random, readChannels);
    return lastGradient;
  }
  return cssImageValue(slide);
}

const writeNavChromeBackground = (value: string) => {
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--nav-chrome-bg-image', value);
  }
  return value;
};

export function preloadNavChromeImages(images: unknown) {
  if (typeof Image === 'undefined') return;
  for (const image of navChromeImagesOf(images)) {
    const preload = new Image();
    preload.src = image;
  }
}

export function applyNavChromeBackground(
  pathname: string,
  images: unknown,
  random: NavChromeRandom = Math.random,
): string {
  const path = navChromeScreenPath(pathname);
  const list = navChromeImagesOf(images);
  const imagesKey = list.join('|');

  if (!lastPath) {
    lastPath = path;
    lastImagesKey = imagesKey;
  } else if (isNavChromeSectionArrival(lastPath, path)) {
    lastPath = path;
    lastImagesKey = imagesKey;
  } else if (path !== lastPath || imagesKey !== lastImagesKey) {
    chromeIndex += 1;
    lastPath = path;
    lastImagesKey = imagesKey;
  }

  const colorKey = CHROME_COLOR_VARS.map((name) => readCssChannels(name)).join('|');
  const slideKey = `${chromeIndex}|${imagesKey}|${colorKey}`;
  if (slideKey === lastSlideKey && lastSlideValue) {
    return writeNavChromeBackground(lastSlideValue);
  }

  lastSlideValue = navChromeBackgroundValue(list, chromeIndex, random);
  lastSlideKey = slideKey;
  return writeNavChromeBackground(lastSlideValue);
}

export function resetNavChromeRotation() {
  chromeIndex = 0;
  lastPath = '';
  lastImagesKey = '';
  lastGradient = '';
  lastSlideKey = '';
  lastSlideValue = '';
}
