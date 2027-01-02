import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Input } from '@/components/common/input/input.tsx';
import { Button } from '@/components/common/input/button.tsx';
import { useLicense } from '@/providers/license.provider.tsx';
import { LOGIN } from '@/routes/posr.ts';
import { isLicenseBlocking } from '@/lib/license.ts';
import { formatDateTime, toLuxonDateTime } from '@/lib/datetime.ts';
import { ArrowClockwiseIcon, CheckIcon, KeyIcon } from "@phosphor-icons/react";

function formatLicenseDate(value?: string | null) {
  if (!value) return '';
  const dt = toLuxonDateTime(value);
  return dt.isValid ? formatDateTime(value) : value;
}

function reasonMessage(
  t: (key: string, opts?: any) => string,
  reason: string | null | undefined
): string {
  switch (reason) {
    case 'not_activated':
      return t('lock.notActivated', {
        defaultValue: 'This installation is not activated. Enter your license credentials.',
      });
    case 'revoked':
      return t('lock.revoked', {
        defaultValue: 'This license has been revoked. Contact your administrator.',
      });
    case 'suspended':
      return t('lock.suspended', {
        defaultValue: 'This license has been suspended. Contact your administrator.',
      });
    case 'expired':
      return t('lock.expired', {
        defaultValue: 'This license has expired past the grace period.',
      });
    case 'invalid_signature':
      return t('lock.invalidSignature', {
        defaultValue: 'The stored license could not be verified.',
      });
    case 'not_configured':
      return t('lock.notConfigured', {
        defaultValue: 'License verification is not configured on the gateway.',
      });
    case 'clock_rollback':
      return t('lock.clockRollback', {
        defaultValue:
          'System clock moved backward. Fix the date/time (CMOS battery / NTP) before continuing — sales cannot be posted with a rolled-back clock.',
      });
    case 'clock_behind_server':
      return t('lock.clockBehindServer', {
        defaultValue:
          'This computer\'s clock is behind the license server. Correct the system date/time, then try again.',
      });
    default:
      return t('lock.generic', {
        defaultValue: 'Product license is locked.',
      });
  }
}

/** Public activate / locked license screen. */
export function LicenseScreen() {
  const { t } = useTranslation('license');
  const navigate = useNavigate();
  const { status, activate, renew, heartbeat, refresh, blocking, loading } = useLicense();
  const [licenseKey, setLicenseKey] = useState('');
  const [licenseSecret, setLicenseSecret] = useState('');
  const [label, setLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const showLockCopy = blocking || status?.enforcement;

  const onActivate = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const next = await activate({
        license_key: licenseKey.trim(),
        license_secret: licenseSecret,
        label: label.trim() || undefined,
      });
      if (!isLicenseBlocking(next)) {
        navigate(LOGIN, { replace: true });
      }
    } catch (err: any) {
      setFormError(err?.message || t('errors.activateFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const onRenew = async () => {
    setFormError(null);
    setSubmitting(true);
    try {
      let next;
      try {
        next = await renew();
      } catch {
        try {
          next = await heartbeat();
        } catch {
          next = await refresh();
        }
      }
      if (next && isLicenseBlocking(next)) {
        setFormError(reasonMessage(t, next.reason));
        return;
      }
      if (next && !isLicenseBlocking(next)) {
        navigate(LOGIN, { replace: true });
      }
    } catch (err: any) {
      setFormError(err?.message || t('errors.renewFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-neutral-100 via-neutral-50 to-primary-50 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950 px-4 py-10"
      data-testid="license-screen"
    >
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white/90 p-6 shadow-xl backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/90">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-100 text-primary dark:bg-primary-900 dark:text-primary-200">
            <KeyIcon />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-50">
              {t('title', { defaultValue: 'Product license' })}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              {showLockCopy
                ? reasonMessage(t, status?.reason)
                : t('activate.subtitle', {
                    defaultValue: 'Activate this POS with the key and secret from POSR CRM.',
                  })}
            </p>
          </div>
        </div>

        {status?.enforcement && status.expires_at && (
          <p className="mb-4 text-xs text-neutral-500">
            {t('meta.expires', {
              defaultValue: 'Expires: {{date}}',
              date: formatLicenseDate(status.expires_at),
            })}
            {status.grace_ends_at
              ? ` · ${t('meta.graceEnds', {
                  defaultValue: 'Grace ends: {{date}}',
                  date: formatLicenseDate(status.grace_ends_at),
                })}`
              : ''}
          </p>
        )}

        {(blocking || formError) && (
          <div
            role="alert"
            className="mb-4 flex flex-col items-start gap-3 rounded-lg border-l-4 border-danger-500 bg-danger-50 px-3 py-3 text-sm text-danger-900 dark:bg-danger-950 dark:text-danger-100"
          >
            <span className="font-semibold shrink-0">{t('errors.alertTitle')}</span>
            <span>{formError || reasonMessage(t, status?.reason)}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={onActivate}>
          <div>
            <Input
              label={t('activate.licenseKey', { defaultValue: 'License key' })}
              name="license_key"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              autoComplete="off"
              required
            />
          </div>
          <div>
            <Input
              label={t('activate.licenseSecret', { defaultValue: 'License secret' })}
              name="license_secret"
              type="password"
              value={licenseSecret}
              onChange={(e) => setLicenseSecret(e.target.value)}
              autoComplete="off"
              required
            />
          </div>
          <div>
            <Input
              label={t('activate.label', { defaultValue: 'Device label (optional)' })}
              name="label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="submit" variant="primary" isLoading={submitting} disabled={loading}>
              {t('activate.submit', { defaultValue: 'Activate' })}
            </Button>
            {status?.activated && (
              <Button
                type="button"
                variant="secondary"
                icon={ArrowClockwiseIcon}
                isLoading={submitting}
                disabled={loading}
                onClick={() => void onRenew()}
              >
                {t('activate.renew', { defaultValue: 'Check renewal' })}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

/** Full-screen blocker used inside ProtectedRoute when license is locked. */
export function LicenseLockOverlay() {
  return <LicenseScreen />;
}
