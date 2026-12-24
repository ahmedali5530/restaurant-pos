import {createContext, PropsWithChildren, useContext, useEffect, useMemo, useState} from "react";
import {Outlet, useLocation, useSearchParams} from "react-router";
import {useAtomValue} from "jotai";
import {useTranslation} from "react-i18next";
import i18n from "@/lib/i18n.ts";
import {Sidebar} from "@/screens/partials/sidebar.tsx";
import {cn} from "@/lib/utils.ts";
import {appState} from "@/store/jotai.ts";
import {isBareChromePath, resolvePageTitle, usesShellPadding} from "@/lib/page-title.ts";
import {DELIVERY, MENU, ORDER_DISPLAY} from "@/routes/posr.ts";
import {normalizePath} from "@/routes/section-pages.ts";

interface Props extends PropsWithChildren {
  gap?: boolean
  overflowHidden?: boolean
  containerClassName?: string
  showSidebar?: boolean
  padded?: boolean
  pageTitle?: string | null
}

type LayoutChromeValue = {
  orderDisplaySidebar: boolean
  setOrderDisplaySidebar: (value: boolean | ((prev: boolean) => boolean)) => void
};

const LayoutChromeContext = createContext<LayoutChromeValue>({
  orderDisplaySidebar: false,
  setOrderDisplaySidebar: () => undefined,
});

export const useLayoutChrome = () => useContext(LayoutChromeContext);

const OVERFLOW_HIDDEN_PATHS = new Set([
  '/orders',
  '/kitchen',
  '/order-display',
  '/summary',
  '/closing',
]);

export const Layout = ({
  showSidebar = true, padded = false, pageTitle = null, ...props
}: Props) => {
  return (
    <div className={
      cn(
        "max-h-[calc(100vh_-_var(--app-toolbar-h))] h-[calc(100vh_-_var(--app-toolbar-h))]",
        props.overflowHidden ? 'overflow-hidden' : 'overflow-auto'
      )
    }>
      <div className="flex h-full min-h-0 overflow-visible">
        {showSidebar && (
          <div className="relative z-40 flex-grow-0 flex-shrink-0 w-16 h-full min-h-0 overflow-visible">
            <Sidebar/>
          </div>
        )}

        <div className={
          cn(
            "flex flex-col flex-auto min-h-0 h-full overflow-auto max-h-[calc(100vh_-_var(--app-toolbar-h))]",
            padded && "p-5",
            props.containerClassName
          )
        }>
          {pageTitle ? (
            <h1
              data-testid="page-title"
              className="mb-3 shrink-0 text-sm font-semibold text-muted truncate"
            >
              {pageTitle}
            </h1>
          ) : null}
          <div className="flex-1 min-h-0">
            {props.children}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Persistent rail, flyout, padding, and page title around in-app routes. */
export const AppShell = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = useAtomValue(appState);
  const {t} = useTranslation([
    'navigation',
    'inventory',
    'admin',
    'delivery',
    'accounts',
    'hr',
    'integrations',
  ]);
  const [orderDisplaySidebar, setOrderDisplaySidebar] = useState(false);

  useEffect(() => {
    void i18n.loadNamespaces([
      'navigation',
      'inventory',
      'admin',
      'delivery',
      'accounts',
      'hr',
      'integrations',
    ]);
  }, []);
  const path = normalizePath(location.pathname);
  const docsTableless = searchParams.get('docs_tableless') === '1';
  const menuOrdering = path === MENU && !docsTableless && state.showFloor !== true && state.showPersons !== true;
  const printOrReport = isBareChromePath(path) && path !== MENU;
  const bareChrome = path === MENU || printOrReport;

  useEffect(() => {
    if (path !== ORDER_DISPLAY) {
      setOrderDisplaySidebar(false);
    }
  }, [path]);

  const showSidebar = useMemo(() => {
    if (printOrReport) return false;
    if (path === MENU) {
      return docsTableless || state.showFloor === true || state.showPersons === true;
    }
    if (path === ORDER_DISPLAY) return orderDisplaySidebar;
    return true;
  }, [docsTableless, orderDisplaySidebar, path, printOrReport, state.showFloor, state.showPersons]);

  const overflowHidden = menuOrdering
    || OVERFLOW_HIDDEN_PATHS.has(path)
    || path === DELIVERY
    || path.startsWith(`${DELIVERY}/`);

  const chrome = useMemo(
    () => ({orderDisplaySidebar, setOrderDisplaySidebar}),
    [orderDisplaySidebar],
  );

  return (
    <LayoutChromeContext.Provider value={chrome}>
      <Layout
        showSidebar={showSidebar}
        overflowHidden={overflowHidden || printOrReport}
        padded={!bareChrome && usesShellPadding(path)}
        pageTitle={bareChrome ? null : resolvePageTitle(path, t)}
        containerClassName={cn(
          menuOrdering && 'overflow-hidden',
          path === ORDER_DISPLAY && 'overflow-hidden',
          path === '/settings' && '[overflow-anchor:none]',
          path === '/tip-distribution' && 'flex flex-col gap-5',
        )}
      >
        <Outlet/>
      </Layout>
    </LayoutChromeContext.Provider>
  );
};
