import './assets/css/app.scss';
import 'react-indiana-drag-scroll/dist/style.css'
import ConfigProvider from "antd/es/config-provider";
import {QueryClient, QueryClientProvider,} from '@tanstack/react-query'
import {getAppAntdTheme} from "@/lib/antd-theme.ts";
import {Toaster} from "sonner";
import {Alert} from "./components/common/alert/dialog.tsx";
import React, {useEffect} from "react";
import {PrintProvider} from "@/providers/print.provider.tsx";
import {DatabaseProvider} from "@/providers/database.provider.tsx";
import {DeliveryOrdersProvider} from "@/providers/delivery-orders.provider.tsx";
import {SecurityProvider} from "@/providers/security.provider.tsx";
import {SecurityModal} from "@/components/security/security-modal.tsx";
import {useDeliveryOrders} from "@/hooks/useDeliveryOrders.ts";
import {DeliveryOrderPopup} from "@/components/delivery/delivery-order-popup.tsx";
import {BrowserRouter} from "react-router";
import {TableLockProvider} from "@/providers/table.lock.provider.tsx";
import {AutoCheckCloseProvider} from "@/providers/auto-check-close.provider.tsx";
import {ClosingCycleEnforcementProvider} from "@/providers/closing-cycle-enforcement.provider.tsx";
import {SessionIdleProvider} from "@/providers/session-idle.provider.tsx";
import {AutoClockOutProvider} from "@/providers/auto-clock-out.provider.tsx";
import {I18nProvider} from "@/providers/i18n.provider.tsx";
import {ThemeProvider, useTheme} from "@/providers/theme.provider.tsx";
import {AppRoutes} from "@/routes/app.routes.tsx";
import {IntegrationProvider} from "@/providers/integration.provider.tsx";
import {AiAssistantWidget} from "@/components/ai-assistant/assistant-widget.tsx";
import {MasterNotificationCenter} from "@/components/notifications/master-notification-banner.tsx";
import {AppToolbar} from "./components/common/app-toolbar.tsx";
import {CatalogRefreshPrompt} from "./components/common/catalog-refresh.prompt.tsx";
import {PosStoreProvider} from "@/providers/pos-store.provider.tsx";
import {OwnOpenOrdersAccessBridge} from "@/providers/own-open-orders-access.bridge.tsx";
import {TerminalSyncProvider} from "@/providers/terminal-sync.provider.tsx";
import {SessionExpiryBridge} from "@/providers/session-expiry.bridge.tsx";
import {InlineReportNavigation} from "@/components/reports/inline-report-navigation.tsx";
import {isTauriDesktop} from "@/lib/desktop.ts";
import {DesktopZoomController} from "@/components/desktop/desktop-zoom.tsx";
import {SessionRefreshProvider} from "@/providers/session-refresh.provider.tsx";
import {LicenseProvider} from "@/providers/license.provider.tsx";
import {LicenseGraceBanner} from "@/components/license/license-grace-banner.tsx";
import {IconContext} from "@phosphor-icons/react";

const queryClient = new QueryClient();

/** Renders the delivery order popup when a new order is detected or opened from context (works on any page). */
function GlobalDeliveryOrderPopup() {
  const {selectedOrder, isPopupOpen, closeOrderPopup, refetchDeliveryOrders} = useDeliveryOrders();
  if (!selectedOrder || !isPopupOpen) return null;
  const handleClose = () => {
    closeOrderPopup();
    refetchDeliveryOrders();
  };
  return (
    <DeliveryOrderPopup
      order={selectedOrder}
      open={true}
      onClose={handleClose}
      onOrderUpdate={refetchDeliveryOrders}
    />
  );
}

function AntdThemeBridge({ children }: { children: React.ReactNode }) {
  const { isDark, palette } = useTheme();
  const theme = React.useMemo(
    () => getAppAntdTheme(isDark, palette),
    [isDark, palette],
  );
  return (
    <ConfigProvider theme={theme}>
      {children}
    </ConfigProvider>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      richColors
      position="top-right"
      closeButton={true}
      duration={2000}
    />
  );
}

function App() {
  const [configReady, setConfigReady] = React.useState(() => !isTauriDesktop());

  useEffect(() => {
    if (configReady) return;
    void (async () => {
      try {
        const { applySavedDesktopZoom } = await import('@/lib/desktop-zoom.ts');
        void applySavedDesktopZoom();
        const { hydrateRuntimeConfig, runtimeDefaultLanguage } = await import('@/lib/runtime-config.ts');
        const cfg = await hydrateRuntimeConfig();
        if (cfg?.defaultLanguage) {
          const { default: i18n } = await import('@/lib/i18n.ts');
          const lang = runtimeDefaultLanguage();
          if (lang && i18n.language !== lang) {
            await i18n.changeLanguage(lang);
          }
        }
      } finally {
        setConfigReady(true);
      }
    })();
  }, [configReady]);

  if (!configReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <IconContext.Provider value={{weight: "regular", size: "1.25em"}}>
      <ThemeProvider>
        <AntdThemeBridge>
          <DatabaseProvider>
            <PosStoreProvider>
              <TerminalSyncProvider>
                <IntegrationProvider>
                  <AutoCheckCloseProvider>
                    <ClosingCycleEnforcementProvider>
                      <DeliveryOrdersProvider>
                        <PrintProvider>
                          <TableLockProvider>
                            <SecurityProvider>
                              <LicenseProvider>
                                <BrowserRouter>
                                  <InlineReportNavigation />
                                  <DesktopZoomController />
                                  <SessionExpiryBridge />
                                  <SessionRefreshProvider>
                                    <AppToolbar />
                                    <CatalogRefreshPrompt />
                                    <I18nProvider>
                                      <OwnOpenOrdersAccessBridge />
                                      <LicenseGraceBanner />
                                      <SessionIdleProvider>
                                        <AutoClockOutProvider>
                                          <GlobalDeliveryOrderPopup/>
                                          <MasterNotificationCenter/>
                                          <AiAssistantWidget/>
                                          <AppRoutes/>
                                        </AutoClockOutProvider>
                                      </SessionIdleProvider>
                                    </I18nProvider>
                                  </SessionRefreshProvider>
                                </BrowserRouter>
                                <SecurityModal/>
                              </LicenseProvider>
                            </SecurityProvider>
                          </TableLockProvider>
                        </PrintProvider>
                      </DeliveryOrdersProvider>
                    </ClosingCycleEnforcementProvider>
                  </AutoCheckCloseProvider>
                </IntegrationProvider>
              </TerminalSyncProvider>
            </PosStoreProvider>

            <Alert/>
            <ThemedToaster/>
          </DatabaseProvider>
        </AntdThemeBridge>
      </ThemeProvider>
      </IconContext.Provider>
    </QueryClientProvider>
  );
}

export default App
