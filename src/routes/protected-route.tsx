import {useAtomValue, useSetAtom} from "jotai";
import {Navigate, Outlet, useLocation} from "react-router";
import {useEffect, useState} from "react";
import {appPage} from "@/store/jotai.ts";
import {LICENSE, LOGIN} from "@/routes/posr.ts";
import {WhatsNewDialog} from "@/components/whats-new/whats-new.dialog.tsx";
import {getSessionToken, isGatewayAuthEnabled} from "@/lib/session.ts";
import {useHydrateCurrencySymbol} from "@/hooks/useCurrencySymbol.ts";
import {useLicense} from "@/providers/license.provider.tsx";
import {LicenseLockOverlay} from "@/screens/license.tsx";

export const ProtectedRoute = () => {
  const {user, locked} = useAtomValue(appPage);
  const setPage = useSetAtom(appPage);
  const location = useLocation();
  const [sessionTick, setSessionTick] = useState(0);
  const {blocking, loading: licenseLoading, status} = useLicense();
  useHydrateCurrencySymbol();

  useEffect(() => {
    const onSession = () => setSessionTick((tick) => tick + 1);
    window.addEventListener('posr-session', onSession);
    return () => window.removeEventListener('posr-session', onSession);
  }, []);

  useEffect(() => {
    if (!isGatewayAuthEnabled()) return;
    if (getSessionToken()) return;
    if (!user) return;
    setPage((prev) => ({
      ...prev,
      page: 'Login',
      user: undefined,
      locked: false,
      lockedBy: undefined,
    }));
  }, [sessionTick, user, setPage]);

  if (!user || locked) {
    return <Navigate to={LOGIN} replace state={{from: location}}/>;
  }

  // sessionTick forces re-read of localStorage after posr-session.
  void sessionTick;
  if (isGatewayAuthEnabled() && !getSessionToken()) {
    return <Navigate to={LOGIN} replace state={{from: location}}/>;
  }

  // Product license hard lock (enforcement on + locked/missing/invalid).
  if (!licenseLoading && blocking) {
    if (location.pathname !== LICENSE) {
      return <LicenseLockOverlay/>;
    }
  }

  // First paint while status loads: if enforcement already known locked, block.
  if (licenseLoading && status?.enforcement && blocking) {
    return <LicenseLockOverlay/>;
  }

  return (
    <>
      <Outlet/>
      <WhatsNewDialog/>
    </>
  );
};
