import { getCachedRuntimeConfig } from '@/lib/runtime-config.ts';
import { isTauriDesktop } from '@/lib/desktop.ts';
import { rewriteLoopbackHost, toLoopbackIp } from '@/lib/loopback-url.ts';
import { browserReportsOnline } from '@/lib/desktop-connectivity.ts';

const SESSION_TOKEN_KEY = 'posr_session_token';
const SURREAL_TOKEN_KEY = 'posr_surreal_token';
const SESSION_REFRESH_LOCK_KEY = 'posr_session_refresh_lock';
const SESSION_REFRESH_LOCK_MS = 15_000;

function readStorage(key: string): string | null {
  try {
    const fromLocal = localStorage.getItem(key);
    if (fromLocal) {
      return fromLocal;
    }
    // One-time migrate from sessionStorage (pre multi-tab fix).
    const fromSession = sessionStorage.getItem(key);
    if (fromSession) {
      localStorage.setItem(key, fromSession);
      sessionStorage.removeItem(key);
      return fromSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function isGatewayAuthEnabled(): boolean {
  const raw = String(import.meta.env.VITE_GATEWAY_AUTH ?? 'true').toLowerCase();
  return raw !== 'false' && raw !== '0' && raw !== 'no';
}

function browserLanHost(): string | null {
  if (typeof window === 'undefined' || isTauriDesktop()) return null;
  const host = window.location.hostname?.trim();
  if (!host) return null;
  const lower = host.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower === 'tauri.localhost'
  ) {
    return null;
  }
  return host;
}

export function desktopLoopback(url: string): string {
  if (isTauriDesktop()) return toLoopbackIp(url);
  const host = browserLanHost();
  return host ? rewriteLoopbackHost(url, host) : url;
}

export function getGatewayBaseUrl(): string {
  const central = getCachedRuntimeConfig()?.gatewayUrl?.trim();
  if (central) {
    return desktopLoopback(central.replace(/\/$/, ''));
  }
  const explicit = (import.meta.env.VITE_GATEWAY_URL as string | undefined)?.trim();
  if (explicit) {
    return desktopLoopback(explicit.replace(/\/$/, ''));
  }
  const lanHost = browserLanHost();
  if (lanHost) {
    return `http://${lanHost}:3142`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return desktopLoopback(window.location.origin);
  }
  return '';
}

export function getSessionToken(): string | null {
  return readStorage(SESSION_TOKEN_KEY);
}

export function getSurrealToken(): string | null {
  return readStorage(SURREAL_TOKEN_KEY);
}

export function setSessionTokens(sessionToken: string, surrealToken: string): void {
  localStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
  localStorage.setItem(SURREAL_TOKEN_KEY, surrealToken);
  try {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SURREAL_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function clearSessionTokens(): void {
  try {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(SURREAL_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SURREAL_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function authHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init || {});
  const token = getSessionToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}

export type GatewayLoginResponse = {
  ok: boolean;
  status?: number;
  token?: string;
  surrealToken?: string;
  expiresIn?: number;
  user?: unknown;
  error?: string;
  code?: string;
  attemptsRemaining?: number;
  maxAttempts?: number;
  lockoutMs?: number;
  retryAfterMs?: number;
};

export async function gatewayLogin(payload: {
  method: 'pin' | 'form';
  login: string;
  password: string;
}): Promise<GatewayLoginResponse> {
  const res = await fetch(`${getGatewayBaseUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    // A stalled localhost lookup used to leave the login screen spinning.
    signal: AbortSignal.timeout(8_000),
  });
  const data = (await res.json().catch(() => ({}))) as GatewayLoginResponse & Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data.error || `Login failed (${res.status})`,
      code: typeof data.code === 'string' ? data.code : undefined,
      attemptsRemaining: typeof data.attemptsRemaining === 'number' ? data.attemptsRemaining : undefined,
      maxAttempts: typeof data.maxAttempts === 'number' ? data.maxAttempts : undefined,
      lockoutMs: typeof data.lockoutMs === 'number' ? data.lockoutMs : undefined,
      retryAfterMs: typeof data.retryAfterMs === 'number' ? data.retryAfterMs : undefined,
    };
  }
  return { ...data, ok: true, status: res.status };
}

export async function gatewayLogout(): Promise<void> {
  const token = getSessionToken();
  if (!token) return;
  try {
    await fetch(`${getGatewayBaseUrl()}/auth/logout`, {
      method: 'POST',
      headers: authHeaders(),
    });
  } catch {
    // ignore network errors on logout
  }
}

export async function refreshSurrealToken(): Promise<string | null> {
  if (!browserReportsOnline()) {
    return null;
  }
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/auth/db-token`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (!res.ok) {
      // 401 while online is a real session death; callers may invalidate.
      // Network-ish failures still return null without throwing.
      return null;
    }
    const data = await res.json();
    if (data?.surrealToken) {
      localStorage.setItem(SURREAL_TOKEN_KEY, data.surrealToken);
      try {
        sessionStorage.removeItem(SURREAL_TOKEN_KEY);
      } catch {
        // ignore
      }
      return data.surrealToken as string;
    }
    return null;
  } catch {
    // Offline / DNS / CORS — do not treat as session revoke.
    return null;
  }
}

export type GatewayRefreshResponse = {
  ok: boolean;
  token?: string;
  surrealToken?: string;
  expiresIn?: number;
  error?: string;
};

function tryAcquireSessionRefreshLock(): boolean {
  try {
    const now = Date.now();
    const raw = localStorage.getItem(SESSION_REFRESH_LOCK_KEY);
    if (raw) {
      const ts = Number(raw);
      if (Number.isFinite(ts) && now - ts < SESSION_REFRESH_LOCK_MS) {
        return false;
      }
    }
    localStorage.setItem(SESSION_REFRESH_LOCK_KEY, String(now));
    return true;
  } catch {
    return true;
  }
}

function releaseSessionRefreshLock(): void {
  try {
    localStorage.removeItem(SESSION_REFRESH_LOCK_KEY);
  } catch {
    // ignore
  }
}

/**
 * Sliding POS session refresh. Re-issues session + Surreal tokens while the
 * current session JWT is still valid — no re-login. Returns null offline or
 * when the session is already dead (401). Cross-tab lock avoids two tills
 * rotating the same jti at once.
 */
export async function refreshSessionToken(): Promise<GatewayRefreshResponse | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  const current = getSessionToken();
  if (!current) {
    return null;
  }
  if (!tryAcquireSessionRefreshLock()) {
    // Another tab is refreshing; treat as soft skip.
    return null;
  }
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = (await res.json().catch(() => ({}))) as GatewayRefreshResponse;
    if (!res.ok || !data?.token || !data?.surrealToken) {
      return { ok: false, error: data?.error || `Refresh failed (${res.status})` };
    }
    setSessionTokens(data.token, data.surrealToken);
    try {
      window.dispatchEvent(new Event('posr-session'));
    } catch {
      // ignore
    }
    return { ...data, ok: true };
  } catch {
    // Offline / DNS / CORS — do not treat as session revoke.
    return null;
  } finally {
    releaseSessionRefreshLock();
  }
}

function decodeJwtPayload(token: string): any | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    return JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

/** Decode JWT `exp` without verifying — used only for proactive refresh. */
export function isJwtExpiredOrNearExpiry(
  token: string | null | undefined,
  skewSeconds = 120
): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return !payload;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}

/**
 * True when remaining lifetime is at or below `fraction` of total lifetime
 * (from iat→exp). Used for sliding session refresh while the till is in use.
 */
export function shouldRefreshSessionToken(
  token: string | null | undefined,
  fraction = 0.5
): boolean {
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  const now = Date.now();
  const expMs = payload.exp * 1000;
  if (now >= expMs) return true;
  const iatMs =
    typeof payload.iat === 'number' ? payload.iat * 1000 : expMs - 7 * 24 * 60 * 60 * 1000;
  const lifetime = Math.max(expMs - iatMs, 1);
  const remaining = expMs - now;
  return remaining <= lifetime * fraction;
}

export function isSurrealAuthError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const name = error instanceof Error ? error.name : '';
  const haystack = `${name} ${message}`.toLowerCase();
  return (
    haystack.includes('notallowed') ||
    haystack.includes('token has expired') ||
    haystack.includes('token expired') ||
    haystack.includes('invalid token') ||
    haystack.includes('expired token') ||
    haystack.includes('authentication')
  );
}

/** Clear POS + Surreal tokens and notify providers (forces login in gateway mode). */
export function invalidateGatewaySession(): void {
  clearSessionTokens();
  try {
    window.dispatchEvent(new Event('posr-session'));
  } catch {
    // ignore
  }
}

export class SessionAuthError extends Error {
  constructor(message = 'Session expired. Please sign in again.') {
    super(message);
    this.name = 'SessionAuthError';
  }
}

export function isSidecarSessionAuthFailure(status: number, errorMessage?: string): boolean {
  if (status !== 401) {
    return false;
  }
  const msg = String(errorMessage ?? '').toLowerCase();
  return (
    msg.includes('unauthorized') ||
    msg.includes('invalid or expired session') ||
    msg.includes('invalid token type')
  );
}

export type ApiErrorBody = {
  ok?: boolean;
  success?: boolean;
  error?: string;
};

/**
 * Decide whether a failed fetch to a sidecar (api, payments, etc.) should clear
 * the POS session. Module routes wrap errors as `{ success: false }`; gateway
 * session middleware uses `{ ok: false }`. Upstream AI 401s must not log the
 * user out.
 */
export function shouldInvalidateSessionFromApiError(
  status: number,
  body: ApiErrorBody | null,
  errorMessage?: string,
): boolean {
  if (!isGatewayAuthEnabled() || status !== 401) {
    return false;
  }
  if (body?.ok === false) {
    return isSidecarSessionAuthFailure(status, errorMessage);
  }
  if (body?.success === false) {
    return false;
  }
  const msg = String(errorMessage ?? '').toLowerCase();
  return msg.includes('invalid or expired session') || msg.includes('invalid token type');
}

/** Invalidate gateway session when a sidecar rejects the POS session JWT. */
export function invalidateSessionOnSidecarAuthFailure(
  status: number,
  errorMessage?: string,
  body: ApiErrorBody | null = null,
): boolean {
  if (!shouldInvalidateSessionFromApiError(status, body, errorMessage)) {
    return false;
  }
  invalidateGatewaySession();
  return true;
}

/** Append gateway session JWT to the Surreal WS URL for the relay. */
export function withGatewayWsToken(wsUrl: string, sessionToken: string): string {
  try {
    const url = new URL(wsUrl);
    url.searchParams.set('token', sessionToken);
    return url.toString();
  } catch {
    const join = wsUrl.includes('?') ? '&' : '?';
    return `${wsUrl}${join}token=${encodeURIComponent(sessionToken)}`;
  }
}
