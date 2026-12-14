import React, { useEffect, useRef } from 'react';
import {
  getSessionToken,
  isGatewayAuthEnabled,
  refreshSessionToken,
  shouldRefreshSessionToken,
} from '@/lib/session.ts';

const SESSION_EVENT = 'posr-session';
/** How often to check whether the session JWT should be slid forward. */
const CHECK_INTERVAL_MS = 15 * 60 * 1000;

interface SessionRefreshProviderProps {
  children: React.ReactNode;
}

/**
 * Proactively slides the POS session JWT (and Surreal token) while the till is
 * in use, so staff do not need to re-login when GATEWAY_JWT_TTL elapses.
 */
export const SessionRefreshProvider: React.FC<SessionRefreshProviderProps> = ({
  children,
}) => {
  const inFlight = useRef<Promise<unknown> | null>(null);

  useEffect(() => {
    if (!isGatewayAuthEnabled()) {
      return;
    }

    const maybeRefresh = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
      }
      const token = getSessionToken();
      if (!token || !shouldRefreshSessionToken(token)) {
        return;
      }
      if (inFlight.current) {
        return;
      }
      inFlight.current = refreshSessionToken()
        .then((result) => {
          // Hard failure while online means the session is dead — leave tokens
          // alone here; SessionExpiryBridge / sync 401 paths handle logout.
          if (result && result.ok === false && getSessionToken()) {
            console.warn('Session refresh failed:', result.error || 'unknown');
          }
        })
        .finally(() => {
          inFlight.current = null;
        });
    };

    maybeRefresh();
    const intervalId = window.setInterval(maybeRefresh, CHECK_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        maybeRefresh();
      }
    };
    const onOnline = () => maybeRefresh();
    const onSession = () => {
      // After login / another tab refresh, re-evaluate soon.
      maybeRefresh();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener(SESSION_EVENT, onSession);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener(SESSION_EVENT, onSession);
    };
  }, []);

  return <>{children}</>;
};
