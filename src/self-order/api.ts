/**
 * Customer-side client for the gateway's public QR self-order API.
 * Calls are same-origin (`/self-order/...`) — the web server proxies them to
 * the gateway (Vite `server.proxy` in dev, nginx in production).
 */

export interface TaxInfo {
  id: string;
  name: string;
  rate: number;
}

export interface ModifierOption {
  id: string;
  name: string;
  price: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  /** 0 = optional (any number), N = exactly N must be chosen */
  required: number;
  options: ModifierOption[];
}

export interface MenuDish {
  id: string;
  name: string;
  price: number;
  description?: string;
  allergens?: string[];
  taxMode: 'inclusive' | 'exclusive';
  taxes: TaxInfo[];
  categoryIds: string[];
  modifierGroups: ModifierGroup[];
}

export type PaymentGateway =
  | 'local'
  | 'test'
  | 'stripe'
  | 'paypal'
  | 'mpesa'
  | 'telebirr'
  | 'razorpay'
  | 'jazzcash'
  | string;

export interface PaymentMethod {
  id: string;
  name: string;
  gateway: PaymentGateway;
  type?: string;
  requiresPhone?: boolean;
}

export interface PublicMenu {
  restaurant: { name: string; welcomeText: string };
  table: { name: string; number: string; floor: string };
  currency: string;
  theme?: { brand: string; mode: string; customPrimary?: string | null };
  orderTax: TaxInfo | null;
  categories: Array<{ id: string; name: string }>;
  dishes: MenuDish[];
  paymentMethods: PaymentMethod[];
}

export interface CartItemInput {
  dishId: string;
  quantity: number;
  comments?: string;
  modifiers: Record<string, string[]>;
}

export interface Quote {
  currency: string;
  items: Array<{ name: string; quantity: number; options: string[]; comments?: string; amount: number }>;
  subtotal: number;
  taxes: Array<{ name: string; rate: number; amount: number }>;
  taxAmount: number;
  discountAmount?: number;
  discounts?: Array<{ name: string; amount: number }>;
  couponAmount?: number;
  couponCode?: string | null;
  total: number;
}

export interface CheckoutStart {
  checkoutId: string;
  gateway: PaymentGateway;
  quote: Quote;
  payment: {
    intentId: string;
    clientToken: string | null;
    publishableKey: string | null;
    clientId: string | null;
    mode: string | null;
    paymentUrl?: string | null;
    gatewayPayload?: Record<string, unknown> | null;
  } | null;
}

export interface CheckoutStatus {
  checkoutId: string;
  status: 'pending' | 'paid' | 'submitted' | 'expired' | 'failed';
  orderNumber: string | null;
  quote: Quote;
  message: string | null;
  /** True once the kitchen has finished every stage of the order. */
  orderReady?: boolean;
}

export class ApiError extends Error {
  constructor(message: string, public code?: string, public status?: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/self-order/public/${path}`, {
      ...init,
      // Prefer JSON so a misconfigured static host / Vite SPA fallback cannot
      // silently return index.html (Accept */* would allow that).
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Could not reach the restaurant. Check your connection and try again.', 'NETWORK');
  }
  const raw = await response.text();
  let json: any = null;
  try {
    json = raw ? JSON.parse(raw) : null;
  } catch {
    const looksLikeHtml = /^\s*</.test(raw);
    const snippet = raw.replace(/\s+/g, ' ').trim().slice(0, 180);
    console.error('[self-order]', response.status, snippet || '(empty response)');
    throw new ApiError(
      looksLikeHtml
        ? 'Ordering API is not reachable (got a web page instead of data). Make sure the gateway is running and /self-order is proxied.'
        : snippet
          ? `Could not load the menu (${response.status}): ${snippet}`
          : `Could not load the menu (HTTP ${response.status}). Please try again.`,
      'BAD_RESPONSE',
      response.status,
    );
  }
  if (!response.ok || !json?.ok) {
    const message = json?.error || `Something went wrong. Please try again. (HTTP ${response.status})`;
    console.error('[self-order]', response.status, message, json?.code);
    throw new ApiError(message, json?.code, response.status);
  }
  return json as T;
}

const post = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export type QuoteBody = {
  items: CartItemInput[];
  paymentMethodId?: string;
  gateway?: string;
  couponCode?: string;
};

export type CheckoutBody = {
  items: CartItemInput[];
  paymentMethodId: string;
  gateway: string;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  couponCode?: string;
  returnUrl?: string;
  idempotencyKey?: string;
};

export const api = {
  menu: (token: string) => request<PublicMenu>(encodeURIComponent(token)),
  quote: (token: string, body: QuoteBody) => post<Quote>(`${encodeURIComponent(token)}/quote`, body),
  checkout: (token: string, body: CheckoutBody) =>
    post<CheckoutStart>(`${encodeURIComponent(token)}/checkout`, body),
  confirm: (
    token: string,
    checkoutId: string,
    body?: { paymentId?: string; payload?: Record<string, unknown> },
  ) =>
    post<CheckoutStatus>(
      `${encodeURIComponent(token)}/checkout/${encodeURIComponent(checkoutId)}/confirm`,
      body ?? {},
    ),
  status: (token: string, checkoutId: string) =>
    request<CheckoutStatus>(`${encodeURIComponent(token)}/checkout/${encodeURIComponent(checkoutId)}`),
};

export function formatMoney(value: number, currency: string): string {
  try {
    // "Rp 4,788" rather than "IDR 4,788.00": local symbol, no cents on whole amounts.
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function gatewayLabel(gateway: PaymentGateway): string {
  switch (gateway) {
    case 'local':
      return 'Pay here';
    case 'test':
      return 'Demo';
    case 'paypal':
      return 'PayPal';
    case 'stripe':
      return 'Card · Wallet';
    case 'mpesa':
      return 'M-Pesa';
    case 'telebirr':
      return 'Telebirr';
    case 'razorpay':
      return 'Razorpay';
    case 'jazzcash':
      return 'JazzCash';
    default:
      return String(gateway);
  }
}
