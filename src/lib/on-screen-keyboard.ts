import {KITCHEN, MENU, ORDERS, QUICK} from '@/routes/posr.ts';
import {normalizePath} from '@/routes/section-pages.ts';

const ON_SCREEN_KEYBOARD_PATHS = new Set([MENU, QUICK, ORDERS, KITCHEN]);

/** On-screen keyboard is for POS order-taking screens, not back-office forms. */
export const usesOnScreenKeyboard = (pathname: string): boolean =>
  ON_SCREEN_KEYBOARD_PATHS.has(normalizePath(pathname));
