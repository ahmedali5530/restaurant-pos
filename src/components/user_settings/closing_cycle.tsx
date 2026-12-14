import {useEffect, useState} from "react";
import {Controller, useForm} from "react-hook-form";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {Setting} from "@/api/model/setting.ts";
import {Switch} from "@/components/common/input/switch.tsx";
import {TimeField} from "@/components/common/form/rhf-fields.tsx";
import {toast} from "sonner";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {
  CLOSING_CYCLE_CHANGED_EVENT,
  CLOSING_CYCLE_KEY,
  upsertClosingCycleConfigLocal,
} from "@/lib/closing-cycle.ts";
import {useTranslation} from 'react-i18next';

interface ClosingCycleValues {
  enabled: boolean;
  start_time: string;
  end_time: string;
}

const DEFAULT_VALUES: ClosingCycleValues = {
  enabled: true,
  start_time: "06:00",
  end_time: "02:00",
};

export const ClosingCycleSettingsCard = () => {
  const db = useDB();
  const [settings, setSettings] = useState<Setting>();
  const {protectFormSubmit} = useSecurity();
  const { t } = useTranslation(['settings', 'common']);

  const {control, handleSubmit, reset} = useForm<ClosingCycleValues>({
    defaultValues: DEFAULT_VALUES,
  });

  const loadSettings = async () => {
    const [rows] = await db.query(
      `SELECT * FROM ${Tables.settings} WHERE key = $key AND is_global = true`,
      {key: CLOSING_CYCLE_KEY}
    ) as [Setting[] | undefined];
    setSettings(rows?.[0]);
  };

  const saveSettings = async (values: ClosingCycleValues) => {
    const payload: ClosingCycleValues = {
      enabled: values.enabled === true,
      start_time: values.start_time || DEFAULT_VALUES.start_time,
      end_time: values.end_time || DEFAULT_VALUES.end_time,
    };

    let savedId = settings?.id;
    if (settings?.id) {
      await db.merge(settings.id, {values: payload, is_global: true});
    } else {
      const created = await db.create(Tables.settings, {
        key: CLOSING_CYCLE_KEY,
        is_global: true,
        values: payload,
      });
      const row = Array.isArray(created) ? created[0] : created;
      savedId = (row as Setting | undefined)?.id ?? savedId;
    }

    // Keep Dexie catalog in sync so floor/offline gates see the new window immediately.
    await upsertClosingCycleConfigLocal({id: savedId, values: payload}).catch((error) => {
      console.warn("Closing cycle: failed to mirror setting into PosStore", error);
    });

    toast.success(t('settings:closingCycle.updated'));
    window.dispatchEvent(new Event(CLOSING_CYCLE_CHANGED_EVENT));
    await loadSettings();
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  useEffect(() => {
    if (!settings?.values) {
      return;
    }
    const values = settings.values as Partial<ClosingCycleValues>;
    reset({
      enabled: values.enabled === true,
      start_time: values.start_time ?? DEFAULT_VALUES.start_time,
      end_time: values.end_time ?? DEFAULT_VALUES.end_time,
    });
  }, [reset, settings]);

  return (
    <div className="shadow p-5 rounded-xl bg-surface-elevated" data-testid="settings-card-closing-cycle">
      <h2 className="text-xl font-semibold mb-1">{t('settings:closingCycle.title')}</h2>
      <p className="text-sm text-muted mb-5">
        {t('settings:closingCycle.description')}
      </p>
      <form onSubmit={protectFormSubmit(handleSubmit(saveSettings), {
        module: "settings.closing_cycle",
        description: t('settings:closingCycle.saveDescription'),
      })}>
        <div className="grid grid-cols-2 gap-5 mb-5">
          <Controller
            name="enabled"
            control={control}
            render={({field}) => (
              <Switch
                checked={!!field.value}
                onChange={(e) => field.onChange(e.target.checked)}
              >
                {t('common:actions.enabled')}
              </Switch>
            )}
          />
          <div/>
          <TimeField
            name="start_time"
            control={control}
            label={t('settings:closingCycle.startTime')}
          />
          <TimeField
            name="end_time"
            control={control}
            label={t('settings:closingCycle.endTime')}
          />
        </div>
        <button className="btn btn-primary" type="submit">{t('common:actions.save')}</button>
      </form>
    </div>
  );
};
