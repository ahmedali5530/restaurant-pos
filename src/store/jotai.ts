import {atomWithStorage, createJSONStorage, unwrap} from "jotai/utils";
import {atom} from 'jotai';
import {Dish} from "@/api/model/dish.ts";
import {Table} from "@/api/model/table.ts";
import {Category} from "@/api/model/category.ts";
import {ModifierGroup} from "@/api/model/modifier_group.ts";
import {Floor} from "@/api/model/floor.ts";
import {Customer} from "@/api/model/customer.ts";
import {Order, OrderStatus} from "@/api/model/order.ts";
import {MenuItem} from "@/api/model/cart_item.ts";
import {OrderType} from "@/api/model/order_type.ts";
import {User} from "@/api/model/user.ts";
import {LabelValue} from "@/api/model/common.ts";
import {Kitchen} from "@/api/model/kitchen.ts";
import {createStore, del, get, set} from 'idb-keyval'
import {PaymentType} from "@/api/model/payment_type.ts";
import {DishModifierGroup} from "@/api/model/dish_modifier_group.ts";
import type {MenuItemModifierAvailability} from "@/api/model/menu_item_modifier_availability.ts";
import {Menu} from "@/api/model/menu.ts";
import {Tax} from "@/api/model/tax.ts";
import {Extra} from "@/api/model/extra.ts";
import {Discount} from "@/api/model/discount.ts";
import {DiscountReason} from "@/api/model/discount_reason.ts";
import {Coupon} from "@/api/model/coupon.ts";
import {Setting} from "@/api/model/setting.ts";
import {DEFAULT_LANGUAGE, DEFAULT_TEXT_DIRECTION, type AppTextDirection} from "@/lib/languages.ts";
import type {AppBrandId, AppThemePreference, BrandPalette} from "@/lib/theme.ts";


export interface AppStateInterface {
  loggedIn: boolean
  floor?: Floor
  table?: Table
  customer?: Customer
  orderType?: OrderType
  persons?: string
  category?: Category
  dish?: Dish
  order?: {
    id?: string | 'new'
    order?: Order
  }
  orders: Order[]
  showFloor?: boolean
  showPersons?: boolean
  cart: MenuItem[]
  seats: string[]
  seat?: string
  switchTable?: boolean
  /** Device POS shell: restaurant (floors/tables) or retail quick-order */
  posMode?: 'restaurant' | 'retail'
  /** Sale-limit enforcement on FOH (default on; set false to disable). Sold-out always blocks. */
  enforceItemAvailability?: boolean
  /**
   * Device setting: parse in-store / scale EAN-13 (butcher & bakery weigh labels).
   * Stored as a plain object; see ScaleBarcodeConfig in scale-barcode.ts.
   */
  scaleBarcode?: {
    enabled?: boolean
    prefix?: string
    pluStart?: number
    pluLength?: number
    valueStart?: number
    valueLength?: number
    valueMode?: 'weight_grams' | 'price_minor'
    weightDivisor?: number
    priceDivisor?: number
    validateCheckDigit?: boolean
  }
  ordersFilters: {
    users: LabelValue[]
    floors: LabelValue[]
    statuses: LabelValue[]
    orderTypes: LabelValue[]
  }
  orderDisplayFilters: {
    statuses: LabelValue[]
    orderTypes: LabelValue[]
  }
}

export const appState = atomWithStorage<AppStateInterface>(
  "app-state",
  {
    loggedIn: false,
    persons: '1',
    orders: [],
    showFloor: true,
    cart: [],
    seats: [],
    ordersFilters: {
      users: [],
      floors: [],
      statuses: [],
      orderTypes: [],
    },
    orderDisplayFilters: {
      statuses: [{ label: OrderStatus['In Progress'], value: OrderStatus['In Progress'] }],
      orderTypes: [],
    },
  }
);

export type DishSearchType = 'number' | 'both';

export interface MenuConfigInterface {
  showTotalInCart?: boolean

  showTotalInOrderCard?: boolean
  showGroupsInOrderCard?: boolean
  showQuantityInOrderCard?: boolean
  showPriceInOrderCard?: boolean
  showModifierPriceInOrderCard?: boolean
  showModifiersInOrderCard?: boolean
  /** Show touch dish search on the POS menu (this device). */
  enableDishSearch?: boolean
  /** Show #number badge on dish tiles. */
  showDishNumber?: boolean
  /** Search by dish number only, or by name and number. */
  dishSearchType?: DishSearchType
}

export interface AppPageInterface {
  page: string
  locked?: boolean
  lockedBy?: User
  user?: User
  touch?: boolean
  language?: string
  direction?: AppTextDirection
  /** Appearance preference for this device (light / dark / follow OS). */
  theme?: AppThemePreference
  /** Brand color pack for this device (classic / ocean / … / custom). */
  brand?: AppBrandId
  /** Primary hex for brand === 'custom' (e.g. #0046FE). Palette is derived on the fly. */
  customPrimary?: string
  /** Four base colors (hex) for brand === 'custom'; dark variants are derived. */
  customPaletteBase?: { canvas: string; surface: string; foreground: string; primary: string }
  /** @deprecated Prefer customPrimary; kept for older device storage. */
  customPalette?: BrandPalette
  /** Image URLs rotated on the section flyout with a generated primary gradient. */
  navChromeImages?: string[]
  /** Last What's New release date dismissed on this device (YYYY-MM-DD). */
  whatsNewDismissedDate?: string
  /** @deprecated Prefer whatsNewDismissedDate */
  whatsNewDismissedVersion?: string

  menuConfig?: MenuConfigInterface
}

export const appPage = atomWithStorage<AppPageInterface>(
  "app-page",
  {
    page: "Login",
    touch: true,
    language: DEFAULT_LANGUAGE,
    direction: DEFAULT_TEXT_DIRECTION,
    theme: "system",
    brand: "classic",
    menuConfig: {
      showTotalInCart: false,
      showTotalInOrderCard: false,
      showGroupsInOrderCard: false,
      showQuantityInOrderCard: false,
      showPriceInOrderCard: false,
      showModifierPriceInOrderCard: false,
      showModifiersInOrderCard: false,
      enableDishSearch: false,
      showDishNumber: true,
      dishSearchType: 'number',
    }
  },
  createJSONStorage<AppPageInterface>(),
  {getOnInit: true}
);

/** Increment / set true from Settings to force-open the What's New dialog. */
export const whatsNewOpenRequest = atom(false);

/** Terminal-scoped printer routing (this browser). Delivery stays user/global DB. */
export interface SystemPrinterSettings {
  useSystemPrinters: boolean
  temp_print_printers: string[]
  final_print_printers: string[]
  refund_print_printers: string[]
  summary_print_printers: string[]
}

export const defaultSystemPrinterSettings: SystemPrinterSettings = {
  useSystemPrinters: false,
  temp_print_printers: [],
  final_print_printers: [],
  refund_print_printers: [],
  summary_print_printers: [],
};

export const systemPrinterSettings = atomWithStorage<SystemPrinterSettings>(
  'system-printers',
  defaultSystemPrinterSettings,
  createJSONStorage<SystemPrinterSettings>(),
  {getOnInit: true}
);

/** Terminal-scoped: skip final receipt after payment (this browser). */
export const skipFinalPrintOnPayment = atomWithStorage<boolean>(
  'skip-final-print-on-payment',
  false,
  createJSONStorage<boolean>(),
  {getOnInit: true}
);

const appStorageStore = createStore('posr-react', 'jotai-storage')

export const indexedDBStorage = {
  getItem: async (key: string) => {
    const storedValue = await get<string>(key, appStorageStore)
    if (storedValue !== undefined) {
      return storedValue
    }

    if (typeof window === 'undefined') {
      return null
    }

    const legacyValue = window.localStorage.getItem(key)
    if (legacyValue !== null) {
      await set(key, legacyValue, appStorageStore)
      window.localStorage.removeItem(key)
    }

    return legacyValue
  },
  setItem: async (key: string, value: string) => {
    await set(key, value, appStorageStore)
  },
  removeItem: async (key: string) => {
    await del(key, appStorageStore)
  },
}

export interface AppSettingsInterface {
  order_types: OrderType[]
  categories: Category[]
  dishes: Dish[]
  modifier_groups: ModifierGroup[]
  groups_dishes: DishModifierGroup[]
  /** Per parent-dish modifier option availability overrides. */
  modifier_availability: MenuItemModifierAvailability[]
  floors: Floor[]
  tables: Table[]
  kitchens: Kitchen[]
  payment_types: PaymentType[]
  menus: Menu[]
  taxes: Tax[]
  extras: Extra[]
  discounts: Discount[]
  discount_reasons: DiscountReason[]
  coupons: Coupon[]
  settings: Setting[]
  /** Terminal-safe user projection (no passwords/PINs). */
  users: User[]
  workflows?: any[]
  workflow_stages?: any[]
}

const defaultAppSettings: AppSettingsInterface = {
  order_types: [],
  categories: [],
  modifier_groups: [],
  groups_dishes: [],
  modifier_availability: [],
  floors: [],
  tables: [],
  kitchens: [],
  dishes: [],
  payment_types: [],
  menus: [],
  taxes: [],
  extras: [],
  discounts: [],
  discount_reasons: [],
  coupons: [],
  settings: [],
  users: [],
  workflows: [],
  workflow_stages: [],
}

const normalizeAppSettings = (settings?: Partial<AppSettingsInterface>): AppSettingsInterface => ({
  ...defaultAppSettings,
  ...settings
})

const appSettingsStorageAtom = atomWithStorage<AppSettingsInterface>(
  'app-settings',
  defaultAppSettings,
  createJSONStorage<AppSettingsInterface>(() => indexedDBStorage),
  {getOnInit: true}
);

const appSettingsStorageAtomUnwrapped = unwrap(
  appSettingsStorageAtom, () => defaultAppSettings
)

export const appSettings = atom(
  (get) => normalizeAppSettings(get(appSettingsStorageAtomUnwrapped)),
  (
    get,
    set,
    update: AppSettingsInterface | ((prev: AppSettingsInterface) => AppSettingsInterface)
  ) => {
    const current = normalizeAppSettings(get(appSettingsStorageAtomUnwrapped))
    const nextValue =
      typeof update === 'function' ? update(current) : update

    set(appSettingsStorageAtom, normalizeAppSettings(nextValue))
  }
);

export interface AppAlertInterface {
  opened: boolean
  message: string
  type: "info" | "error" | "warning" | "success"
}

export const appAlert = atom<AppAlertInterface>({
  opened: false,
  message: '',
  type: 'info'
})

/** HQ Admin: empty = edit shared base catalog; otherwise SYNC_CLIENT_IDs for branch overrides. */
export const hqCatalogEditBranchIdsAtom = atom<string[]>([])

/** @deprecated use hqCatalogEditBranchIdsAtom */
export const hqCatalogEditBranchIdAtom = atom(
  (get) => get(hqCatalogEditBranchIdsAtom)[0] ?? null,
  (_get, set, next: string | null) => {
    set(hqCatalogEditBranchIdsAtom, next ? [next] : []);
  }
)
export const defaultClosingEnforcementState = {
  orderTakingBlocked: false,
  orderMutationsBlocked: false,
  cycleEndedAt: null as Date | null,
  dayClosingCompleted: false,
  message: null as string | null,
};

export type ClosingEnforcementAtomState = typeof defaultClosingEnforcementState;

export const closingEnforcementAtom = atom<ClosingEnforcementAtomState>(defaultClosingEnforcementState);