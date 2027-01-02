import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/common/input/button.tsx';
import { useLicense } from '@/providers/license.provider.tsx';
import { LICENSE } from '@/routes/posr.ts';
import { isLicenseBlocking, type LicenseStatus } from '@/lib/license.ts';
import { formatDateTime, toLuxonDateTime } from '@/lib/datetime.ts';
import { cn } from '@/lib/utils.ts';
import { ArrowClockwiseIcon, CheckCircleIcon, WarningIcon } from "@phosphor-icons/react";
import {AppIcon} from "@/components/common/icons/app-icon.tsx";

function formatDate(value?: string | null) {
  if (!value) return '—';
  const dt = toLuxonDateTime(value);
  if (!dt.isValid) return value;
  return formatDateTime(value);
}

function reasonCopy(
  t: (key: string, opts?: any) => string,
  reason: string | null | undefined
): string {
  switch (reason) {
    case 'suspended':
      return t('lock.suspended');
    case 'revoked':
      return t('lock.revoked');
    case 'expired':
    case 'past_expiry':
      return t('lock.expired');
    case 'not_activated':
      return t('lock.notActivated');
    case 'invalid_signature':
      return t('lock.invalidSignature');
    case 'clock_rollback':
      return t('lock.clockRollback');
    case 'clock_behind_server':
      return t('lock.clockBehindServer');
    case 'not_configured':
      return t('lock.notConfigured');
    default:
      return t('lock.generic');
  }
}

function AlertBanner({
  tone,
  title,
  body,
}: {
  tone: 'danger' | 'warning' | 'success';
  title: string;
  body?: string;
}) {
  const toneClass =
    tone === 'danger'
      ? 'border-danger-500 bg-danger-50 text-danger-900 dark:bg-danger-950 dark:text-danger-100'
      : tone === 'warning'
        ? 'border-warning-500 bg-warning-50 text-warning-900 dark:bg-warning-950 dark:text-warning-100'
        : 'border-success-500 bg-success-50 text-success-900 dark:bg-success-950 dark:text-success-100';
  const icon = tone === 'success' ? CheckCircleIcon : WarningIcon;

  return (
    <div
      role="alert"
      className={cn('mb-4 flex items-start gap-3 rounded-lg border-l-4 px-3 py-3 text-sm', toneClass)}
    >
      <AppIcon icon={icon} className="mt-0.5 shrink-0 text-base" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {body && <p className="mt-0.5 opacity-90">{body}</p>}
      </div>
    </div>
  );
}

function statusAlert(status: LicenseStatus, t: (key: string, opts?: any) => string) {
  if (status.clock && status.clock.ok === false) {
    return {
      tone: 'danger' as const,
      title: t('settingsCard.alert.clockTitle'),
      body: reasonCopy(t, status.clock.reason || status.reason),
    };
  }
  if (isLicenseBlocking(status) || status.state === 'locked') {
    const stateLabel = t(`settingsCard.states.${status.state}`, { defaultValue: status.state });
    return {
      tone: 'danger' as const,
      title: t('settingsCard.alert.lockedTitle', { state: stateLabel }),
      body: reasonCopy(t, status.reason),
    };
  }
  if (status.state === 'grace' || status.stale_refresh) {
    return {
      tone: 'warning' as const,
      title: t('settingsCard.alert.graceTitle'),
      body: t('banner.grace', { date: formatDate(status.grace_ends_at) }),
    };
  }
  return null;
}

/** Shown only when CRM license enforcement is active on the gateway. */
export function LicenseSettingsCard() {
  const { t } = useTranslation('license');
  const navigate = useNavigate();
  const { status, loading, refresh, renew, heartbeat } = useLicense();
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ tone: 'danger' | 'warning' | 'success'; title: string; body?: string } | null>(
    null
  );

  if (!status?.enforcement) {
    return null;
  }

  const liveAlert = statusAlert(status, t);

  const onRefresh = async () => {
    setBusy(true);
    setFlash(null);
    try {
      let next: LicenseStatus | null = null;
      try {
        next = await renew();
      } catch {
        try {
          next = await heartbeat();
        } catch {
          next = await refresh();
        }
      }

      if (!next) {
        setFlash({
          tone: 'danger',
          title: t('settingsCard.refreshFailed'),
        });
        return;
      }

      const alert = statusAlert(next, t);
      if (alert) {
        setFlash({
          tone: alert.tone,
          title: t('settingsCard.alert.afterCheckTitle'),
          body: [alert.title, alert.body].filter(Boolean).join(' — '),
        });
      } else {
        setFlash({
          tone: 'success',
          title: t('settingsCard.refreshed'),
          body: t('settingsCard.alert.activeBody'),
        });
      }
    } catch (err: any) {
      setFlash({
        tone: 'danger',
        title: t('settingsCard.refreshFailed'),
        body: err?.message || undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        'card',
        (liveAlert?.tone === 'danger' || flash?.tone === 'danger') && 'ring-2 ring-danger-500/70',
        liveAlert?.tone === 'warning' && !flash && 'ring-2 ring-warning-500/60'
      )}
      data-testid="settings-card-license"
    >
      <div className="flex items-start mb-4">
        <div>
          <h2 className="text-xl font-semibold mb-1">{t('settingsCard.title')}</h2>
          <p className="text-sm text-muted">{t('settingsCard.description')}</p>
        </div>
      </div>

      {liveAlert && (
        <AlertBanner tone={liveAlert.tone} title={liveAlert.title} body={liveAlert.body} />
      )}
      {flash && (
        <AlertBanner tone={flash.tone} title={flash.title} body={flash.body} />
      )}

      <dl className="space-y-2 text-sm mb-4">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t('settingsCard.state')}</dt>
          <dd
            className={cn(
              'font-semibold',
              status.state === 'ok' && 'text-success-700 dark:text-success-300',
              status.state === 'grace' && 'text-warning-700 dark:text-warning-300',
              (status.state === 'locked' || status.state === 'invalid' || status.state === 'missing') &&
                'text-danger-700 dark:text-danger-300'
            )}
          >
            {t(`settingsCard.states.${status.state}`, { defaultValue: status.state })}
          </dd>
        </div>
        {status.reason && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('settingsCard.reason')}</dt>
            <dd className="font-medium text-right text-danger-700 dark:text-danger-300">
              {status.reason}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t('settingsCard.product')}</dt>
          <dd className="font-medium">{status.product || '—'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t('settingsCard.expires')}</dt>
          <dd className="font-medium text-right">{formatDate(status.expires_at)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t('settingsCard.graceEnds')}</dt>
          <dd className="font-medium text-right">{formatDate(status.grace_ends_at)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t('settingsCard.refreshUntil')}</dt>
          <dd className="font-medium text-right">{formatDate(status.not_after)}</dd>
        </div>
        {status.clock && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('settingsCard.clock')}</dt>
            <dd
              className={cn(
                'font-medium',
                status.clock.ok
                  ? 'text-success-700 dark:text-success-300'
                  : 'text-danger-700 dark:text-danger-300'
              )}
            >
              {status.clock.ok ? t('settingsCard.clockOk') : t('settingsCard.clockBad')}
            </dd>
          </div>
        )}
      </dl>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          icon={ArrowClockwiseIcon}
          isLoading={busy || loading}
          onClick={() => void onRefresh()}
        >
          {t('settingsCard.refresh')}
        </Button>
        <Button type="button" variant="secondary" onClick={() => navigate(LICENSE)}>
          {t('settingsCard.manage')}
        </Button>
      </div>
    </div>
  );
}
