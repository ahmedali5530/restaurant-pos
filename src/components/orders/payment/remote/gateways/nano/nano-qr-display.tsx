import { ReactQrCode } from '@/lib/react-qr-code.tsx';
import { NanoPaymentDetails } from '@/components/orders/payment/remote/gateways/nano/nano.utils.ts';
import { useTranslation } from 'react-i18next';

type Props = {
  details: NanoPaymentDetails;
};

export function NanoQrDisplay({ details }: Props) {
  const { t } = useTranslation('payment');

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <div className="bg-surface-elevated p-3 rounded border border-border">
        <ReactQrCode value={details.uri} size={160} />
      </div>
      <span className="text-sm font-medium">
        {t('remoteGateway.nanoAmountXno', { amount: details.amountXno })}
      </span>
      <span className="text-xs text-muted text-center break-all">
        {t('remoteGateway.nanoAmountRaw', { amount: details.amountRaw })}
      </span>
      <span className="text-xs text-muted text-center break-all">{details.address}</span>
      <span className="text-xs text-muted text-center">
        {t('remoteGateway.nanoScanHint')}
      </span>
    </div>
  );
}
