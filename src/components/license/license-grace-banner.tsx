import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faExclamationTriangle, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useLicense } from '@/providers/license.provider.tsx';

/** Non-blocking top banner while in commercial grace or stale online-refresh. */
export function LicenseGraceBanner() {
  const { t } = useTranslation('license');
  const { grace, status, blocking } = useLicense();
  const [dismissed, setDismissed] = useState(false);

  if (blocking || !grace || dismissed || !status) {
    return null;
  }

  const staleOnly = status.state === 'ok' && status.stale_refresh;
  const message = staleOnly
    ? t('banner.staleRefresh', {
        defaultValue:
          'License refresh is overdue. Reconnect to renew before the grace period ends.',
      })
    : t('banner.grace', {
        defaultValue:
          'Your product license has expired. The app will lock when the grace period ends.',
        date: status.grace_ends_at
          ? new Date(status.grace_ends_at).toLocaleString()
          : '',
      });

  return (
    <div
      role="status"
      className="pointer-events-auto fixed top-0 inset-x-0 z-[1200] flex justify-center px-3 pt-3"
    >
      <div className="flex w-full max-w-3xl items-start gap-3 rounded-lg border border-warning-500 bg-warning-50 px-4 py-3 shadow-lg dark:bg-warning-950">
        <FontAwesomeIcon
          icon={faExclamationTriangle}
          className="mt-0.5 text-warning-600"
        />
        <p className="flex-1 text-sm text-neutral-900 dark:text-neutral-100">{message}</p>
        <button
          type="button"
          className="shrink-0 opacity-60 hover:opacity-100"
          aria-label={t('banner.dismiss', { defaultValue: 'Dismiss' })}
          onClick={() => setDismissed(true)}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
    </div>
  );
}
