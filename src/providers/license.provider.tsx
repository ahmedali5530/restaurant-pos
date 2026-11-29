import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  activateLicense,
  fetchLicenseStatus,
  heartbeatLicense,
  isLicenseBlocking,
  isLicenseGrace,
  renewLicense,
  type LicenseStatus,
} from '@/lib/license.ts';

/** Poll often enough that CRM suspend/revoke is noticed within about a minute. */
const POLL_MS = 60 * 1000;

type LicenseContextValue = {
  status: LicenseStatus | null;
  loading: boolean;
  error: string | null;
  blocking: boolean;
  grace: boolean;
  refresh: () => Promise<LicenseStatus | null>;
  activate: (input: {
    license_key: string;
    license_secret: string;
    label?: string;
  }) => Promise<LicenseStatus>;
  renew: () => Promise<LicenseStatus>;
  heartbeat: () => Promise<LicenseStatus>;
};

const LicenseContext = createContext<LicenseContextValue | null>(null);

export function LicenseProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<LicenseStatus | null>(null);

  const applyStatus = useCallback((next: LicenseStatus) => {
    statusRef.current = next;
    setStatus(next);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchLicenseStatus();
      applyStatus(next);
      return next;
    } catch (err: any) {
      // Gateway unreachable: keep last known status so offline grace/lock still applies.
      setError(err?.message || 'License status unavailable');
      return statusRef.current;
    } finally {
      setLoading(false);
    }
  }, [applyStatus]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => {
      void refresh();
    }, POLL_MS);
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const activate = useCallback(
    async (input: { license_key: string; license_secret: string; label?: string }) => {
      const next = await activateLicense(input);
      applyStatus(next);
      return next;
    },
    [applyStatus]
  );

  const renew = useCallback(async () => {
    const next = await renewLicense();
    applyStatus(next);
    return next;
  }, [applyStatus]);

  const heartbeat = useCallback(async () => {
    const next = await heartbeatLicense();
    applyStatus(next);
    return next;
  }, [applyStatus]);

  const value: LicenseContextValue = {
    status,
    loading,
    error,
    blocking: isLicenseBlocking(status),
    grace: isLicenseGrace(status),
    refresh,
    activate,
    renew,
    heartbeat,
  };

  return <LicenseContext.Provider value={value}>{children}</LicenseContext.Provider>;
}

export function useLicense(): LicenseContextValue {
  const ctx = useContext(LicenseContext);
  if (!ctx) {
    throw new Error('useLicense must be used within LicenseProvider');
  }
  return ctx;
}
