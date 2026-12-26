import {useEffect, useRef, useState} from 'react';
import {Outlet, useLocation, useNavigate} from 'react-router';
import {useAtomValue} from 'jotai';
import {useTranslation} from 'react-i18next';
import {appPage} from '@/store/jotai.ts';
import {useSecurity} from '@/hooks/useSecurity.ts';
import {getDefaultAppPath} from '@/lib/build-modules.ts';
import {
  canUseStoredModuleGrant,
  hasModuleGrant,
  scheduleModuleGrantBootClose,
  storeModuleGrant,
} from '@/lib/module-grant.ts';
import {getUserModules, moduleMatchCandidates} from '@/lib/access.rules.ts';
import {PageLoader} from '@/components/common/loader/page-loader.tsx';
import {resolveRouteModule} from '@/routes/route-modules.ts';

const userHasModule = (user: unknown, module?: string) => {
  if (!module) return true;
  const roles = getUserModules(user as any);
  return moduleMatchCandidates(module).some((candidate) => roles.includes(candidate));
};

const bootGrantAllows = (module?: string) => {
  return Boolean(module && canUseStoredModuleGrant() && hasModuleGrant(module));
};

const memoryAllowsModule = (user: unknown, module?: string) => {
  return userHasModule(user, module) || bootGrantAllows(module);
};

export const ModuleGuard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {user} = useAtomValue(appPage);
  const {protectAction} = useSecurity();
  const {t} = useTranslation('navigation');
  const requiredModule = resolveRouteModule(location.pathname);
  const visitKey = `${user?.id ?? ''}:${location.pathname}${location.search}`;
  const memoryAllowed = memoryAllowsModule(user, requiredModule);
  const [allowedKey, setAllowedKey] = useState<string | null>(
    memoryAllowed ? visitKey : null,
  );
  const allowedVisit = useRef<string | null>(memoryAllowed ? visitKey : null);
  const requestId = useRef(0);
  const protectActionRef = useRef(protectAction);
  const navigateRef = useRef(navigate);
  const tRef = useRef(t);
  protectActionRef.current = protectAction;
  navigateRef.current = navigate;
  tRef.current = t;

  useEffect(() => scheduleModuleGrantBootClose(), []);

  useEffect(() => {
    const module = resolveRouteModule(location.pathname);
    if (!module) {
      allowedVisit.current = visitKey;
      setAllowedKey(visitKey);
      return;
    }
    if (
      allowedVisit.current === visitKey
      || userHasModule(user, module)
      || bootGrantAllows(module)
    ) {
      allowedVisit.current = visitKey;
      setAllowedKey(visitKey);
      return;
    }

    const id = ++requestId.current;
    setAllowedKey(null);

    void protectActionRef.current(() => {
      if (requestId.current !== id) return;
      storeModuleGrant(module);
      allowedVisit.current = visitKey;
      setAllowedKey(visitKey);
    }, {
      module,
      description: tRef.current('authenticateToAccess', {module}),
      onCancel: () => {
        if (requestId.current !== id) return;
        const historyIdx = (window.history.state as {idx?: number} | null)?.idx;
        if (typeof historyIdx === 'number' && historyIdx > 0) {
          navigateRef.current(-1);
          return;
        }
        navigateRef.current(getDefaultAppPath(), {replace: true});
      },
    });

    return () => {
      requestId.current += 1;
    };
  }, [visitKey, location.pathname, user, user?.id]);

  if (!requiredModule) {
    return <Outlet/>;
  }

  if (!memoryAllowed && allowedKey !== visitKey) {
    return <PageLoader fill="content"/>;
  }

  return <Outlet/>;
};
