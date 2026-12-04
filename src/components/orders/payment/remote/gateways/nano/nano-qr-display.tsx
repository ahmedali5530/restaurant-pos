import { ReactQrCode } from '@/lib/react-qr-code.tsx';
import { NanoPaymentDetails } from '@/components/orders/payment/remote/gateways/nano/nano.utils.ts';

type Props = {
  details: NanoPaymentDetails;
};

export function NanoQrDisplay({ details }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <div className="bg-surface-elevated p-3 rounded border border-border">
        <ReactQrCode value={details.uri} size={160} />
      </div>
      <span className="text-sm font-medium">Amount: {details.amountXno} XNO</span>
      <span className="text-xs text-muted text-center break-all">
        Exact amount (raw): {details.amountRaw}
      </span>
      <span className="text-xs text-muted text-center break-all">{details.address}</span>
      <span className="text-xs text-muted text-center">
        Scan with a Nano wallet. Send the exact amount shown; it identifies this payment.
      </span>
    </div>
  );
}
