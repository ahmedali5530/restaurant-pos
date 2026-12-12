import { useTranslation } from 'react-i18next';
import {REPORTS_SALE_VS_CONSUMPTION} from "@/routes/posr.ts";
import {DateRange} from "@/components/reports/filters/date.range.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {ReactSelect} from "@/components/common/input/custom.react.select.tsx";
import useApi, {SettingsData} from "@/api/db/use.api.ts";
import {Tables} from "@/api/db/tables.ts";
import {InventoryItem} from "@/api/model/inventory_item.ts";
import {InventoryLocation} from "@/api/model/inventory_location.ts";

const toOption = <T extends { id?: any }>(
  item: T | undefined,
  label: string
) => {
  if (!item?.id) {
    return null;
  }

  const value =
    typeof item.id === "string" ? item.id : item.id.toString?.() ?? String(item.id);

  return {
    label,
    value,
  };
};

const notNull = <T,>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

export const SaleVsConsumptionFilter = () => {
  const { t } = useTranslation('reports');
  const {data: locationsData, isLoading: loadingLocations} = useApi<SettingsData<InventoryLocation>>(
    Tables.inventory_locations,
    [],
    ['name asc'],
    0,
    9999,
  );
  const {data: itemsData, isLoading: loadingItems} = useApi<SettingsData<InventoryItem>>(
    Tables.inventory_items,
    ['deleted_at = none'],
    ['name asc'],
    0,
    9999,
  );

  const locationOptions = (locationsData?.data || [])
    .filter((location) => location.is_active !== false)
    .map((location) => toOption(location, location.name))
    .filter(notNull);

  return (
    <form
      action={REPORTS_SALE_VS_CONSUMPTION}
      className="flex flex-col gap-4 items-start w-full"
      target="_blank"
    >
      <DateRange isRequired label="Select a range" />

      <div className="w-full flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="sale-vs-consumption-location" className="form-label">
            {t('filters.location')}
          </label>
          <ReactSelect
            id="sale-vs-consumption-location"
            name="location"
            isClearable
            isLoading={loadingLocations}
            className="w-full"
            placeholder={t('filters.allLocations')}
            options={locationOptions}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="sale-vs-consumption-items" className="form-label">
            {t('labels.inventoryItems')}
          </label>
          <ReactSelect
            id="sale-vs-consumption-items"
            name="items[]"
            isMulti
            isLoading={loadingItems}
            className="w-full"
            options={(itemsData?.data || [])
              .map((item) =>
                toOption(
                  item,
                  `${item.name}${item.code ? ` - ${item.code}` : ""}`.trim(),
                ),
              )
              .filter(notNull)}
          />
        </div>
      </div>

      <Button
        variant="primary"
        filled
        type="submit"
      >{t('filters.generate')}</Button>
    </form>
  );
};
