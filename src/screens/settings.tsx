import { Layout } from "@/screens/partials/layout.tsx";
import {Printersettings} from "@/components/user_settings/printers.tsx";
import {PrintOptionsSettingsCard} from "@/components/user_settings/print_options.tsx";
import {ServiceChargesSettings} from "@/components/user_settings/service_charges.tsx";
import {CacheSettings} from "@/components/user_settings/cache.tsx";
import {CatalogSyncSettingsCard} from "@/components/user_settings/catalog_sync.tsx";
import {TouchSettings} from "@/components/user_settings/touch.tsx";
import {PosModeSettings} from "@/components/user_settings/pos_mode.tsx";
import {ItemAvailabilitySettings} from "@/components/user_settings/item_availability.tsx";
import {ScaleBarcodeSettings} from "@/components/user_settings/scale_barcode.tsx";
import {MenusSettings} from "@/components/user_settings/menus.tsx";
import {AutoCheckCloseSettingsCard} from "@/components/user_settings/auto_check_close.tsx";
import {ClosingCycleSettingsCard} from "@/components/user_settings/closing_cycle.tsx";
import {NumberPolicySettingsCard} from "@/components/user_settings/number_policy.tsx";
import {LanguageSettings} from "@/components/user_settings/language.tsx";
import {ThemeSettings} from "@/components/user_settings/theme.tsx";
import {BrandingSettingsCard} from "@/components/user_settings/branding.tsx";
import {CustomerDisplaySettingsCard} from "@/components/user_settings/customer_display.tsx";
import {TranslateReceiptsSettingsCard} from "@/components/user_settings/translate_receipts.tsx";
import {ItemsVisibilityConfig} from "@/components/user_settings/items_visibility_config.tsx";
import {ShowInclusivePricesSettingsCard} from "@/components/user_settings/show_inclusive_prices.tsx";
import {ShowOnlyOwnOpenOrdersSettingsCard} from "@/components/user_settings/show_only_own_open_orders.tsx";
import {ShowFloorTableAmountSettingsCard} from "@/components/user_settings/show_floor_table_amount.tsx";
import {CurrencySymbolSettingsCard} from "@/components/user_settings/currency_symbol.tsx";
import {DishCommentTagsSettingsCard} from "@/components/user_settings/dish_comment_tags.tsx";
import {InventorySettingsCard} from "@/components/user_settings/inventory_settings.tsx";
import {WhatsNewSettingsCard} from "@/components/user_settings/whats_new.tsx";
import {SessionSecuritySettingsCard} from "@/components/user_settings/session_security.tsx";
import {AutoClockOutSettingsCard} from "@/components/user_settings/auto_clock_out.tsx";
import {DesktopSurqlImportCard} from "@/components/user_settings/desktop_surql_import.tsx";
import {DesktopZoomCard} from "@/components/desktop/desktop-zoom.tsx";
import {BackupRestoreSettings} from "@/components/user_settings/backup_restore.tsx";
import {LicenseSettingsCard} from "@/components/user_settings/license.tsx";
import {useTranslation} from "react-i18next";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {PropsWithChildren} from "react";
import {useLicense} from "@/providers/license.provider.tsx";

function MasonryItem({ children }: PropsWithChildren) {
  return <div className="break-inside-avoid mb-5 [overflow-anchor:none]">{children}</div>;
}

export const Settings = () => {
  const {t: tNav} = useTranslation('navigation');
  const { status: licenseStatus } = useLicense();

  return (
    <Layout containerClassName="p-5 [overflow-anchor:none]">
      <DocumentTitle parts={[tNav('sidebar.settings')]} />
      <div className="mb-5" data-testid="settings-backup-restore">
        <BackupRestoreSettings />
      </div>
      {/*
        CSS columns packs uneven card heights (masonry). Grid left large gaps in each row.
        overflow-anchor + break-inside-avoid keep focus/clicks from reshuffling scroll.
      */}
      <div
        className="columns-1 md:columns-2 lg:columns-3 gap-5"
        data-testid="settings-page"
      >
        <MasonryItem><WhatsNewSettingsCard /></MasonryItem>
        <MasonryItem><DesktopSurqlImportCard /></MasonryItem>
        <MasonryItem><DesktopZoomCard /></MasonryItem>
        {licenseStatus?.enforcement && (
          <MasonryItem><LicenseSettingsCard /></MasonryItem>
        )}
        <MasonryItem><CacheSettings /></MasonryItem>
        <MasonryItem><CatalogSyncSettingsCard /></MasonryItem>
        <MasonryItem><LanguageSettings /></MasonryItem>
        <MasonryItem><ThemeSettings /></MasonryItem>
        <MasonryItem><BrandingSettingsCard /></MasonryItem>
        <MasonryItem><CustomerDisplaySettingsCard /></MasonryItem>
        <MasonryItem><TranslateReceiptsSettingsCard /></MasonryItem>
        <MasonryItem><Printersettings /></MasonryItem>
        <MasonryItem><PrintOptionsSettingsCard /></MasonryItem>
        <MasonryItem><MenusSettings /></MasonryItem>
        <MasonryItem><ServiceChargesSettings /></MasonryItem>
        <MasonryItem><ClosingCycleSettingsCard /></MasonryItem>
        <MasonryItem><NumberPolicySettingsCard /></MasonryItem>
        <MasonryItem><AutoCheckCloseSettingsCard /></MasonryItem>
        <MasonryItem><SessionSecuritySettingsCard /></MasonryItem>
        <MasonryItem><AutoClockOutSettingsCard /></MasonryItem>
        <MasonryItem><ShowInclusivePricesSettingsCard /></MasonryItem>
        <MasonryItem><ShowOnlyOwnOpenOrdersSettingsCard /></MasonryItem>
        <MasonryItem><ShowFloorTableAmountSettingsCard /></MasonryItem>
        <MasonryItem><CurrencySymbolSettingsCard /></MasonryItem>
        <MasonryItem><DishCommentTagsSettingsCard /></MasonryItem>
        <MasonryItem><TouchSettings /></MasonryItem>
        {__BUILD_MODULE_quick__ && (
          <MasonryItem><PosModeSettings /></MasonryItem>
        )}
        <MasonryItem><ItemAvailabilitySettings /></MasonryItem>
        {__BUILD_MODULE_quick__ && (
          <MasonryItem><ScaleBarcodeSettings /></MasonryItem>
        )}
        <MasonryItem><InventorySettingsCard /></MasonryItem>
        <MasonryItem><ItemsVisibilityConfig /></MasonryItem>
      </div>
    </Layout>
  );
}
