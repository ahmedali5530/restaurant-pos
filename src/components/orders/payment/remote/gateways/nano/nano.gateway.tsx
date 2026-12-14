import { RemoteGatewayAdapter } from "@/components/orders/payment/remote/gateways/types.ts";
import {
  NANO_POLL_INTERVAL_MS,
  NANO_POLL_MAX_ATTEMPTS,
  readNanoPaymentDetails,
} from "@/components/orders/payment/remote/gateways/nano/nano.utils.ts";
import { NanoQrDisplay } from "@/components/orders/payment/remote/gateways/nano/nano-qr-display.tsx";
import {
  AfterIntentCreatedInput,
  PendingRemoteIntent,
} from "@/components/orders/payment/remote/core/types.ts";
import { verifyPayment } from "@/lib/payment.service.ts";
import { toast } from "sonner";
import i18n from "@/lib/i18n.ts";

const GATEWAY = "Nano";

/**
 * Receive-only Nano (XNO) gateway. The payment server derives an exact raw
 * amount (with a per-intent tail) and a nano: URI; the POS shows it as a QR
 * and polls /payments/verify, which reads the merchant's node. There are no
 * Nano webhooks, so the webhook result endpoint is not consulted.
 */
export const nanoGatewayAdapter: RemoteGatewayAdapter = {
  gateway: "nano",
  resolveCurrency: () => import.meta.env.VITE_CURRENCY || "USD",
  preparePayment: async () => ({ proceed: true }),
  onIntentCreated({ intent }: AfterIntentCreatedInput) {
    if (intent.paymentUrl) {
      toast.success(i18n.t('payment:remoteGateway.scanQr', { gateway: GATEWAY }));
      return;
    }
    toast.success(i18n.t('payment:remoteGateway.intentCreated', { gateway: GATEWAY }));
  },
  startStatusPolling(pendingIntent, context, handlers) {
    let attempts = 0;
    let stopped = false;
    let inFlight = false;
    const timer = setInterval(() => {
      void (async () => {
        if (stopped || inFlight) return;
        attempts += 1;
        if (attempts > NANO_POLL_MAX_ATTEMPTS) {
          stopped = true;
          clearInterval(timer);
          handlers.onStatusChange("timeout");
          toast.warning(i18n.t('payment:remoteGateway.paymentTimedOut', { gateway: GATEWAY }));
          return;
        }
        inFlight = true;
        try {
          const orderId = context.order.id.toString();
          const result = await verifyPayment({
            gateway: "nano",
            intentId: pendingIntent.intentId,
            orderId,
            metadata: {
              orderId,
              invoiceNumber: context.order.invoice_number,
              paymentTypeId: pendingIntent.paymentType.id.toString(),
            },
          });
          if (result.status === "paid") {
            stopped = true;
            clearInterval(timer);
            handlers.onSettled(result);
            return;
          }
          if (result.status === "failed" || result.status === "canceled") {
            stopped = true;
            clearInterval(timer);
            handlers.onStatusChange(result.status);
            toast.error(i18n.t('payment:remoteGateway.paymentStatus', { gateway: GATEWAY, status: result.status }));
            return;
          }
          handlers.onStatusChange(result.status);
        } catch {
          // Keep polling until timeout
        } finally {
          inFlight = false;
        }
      })();
    }, NANO_POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  },
  renderPendingDetail(intent: PendingRemoteIntent) {
    const details = readNanoPaymentDetails(intent.gatewayPayload);
    if (!details) return null;
    return <span> · {details.amountXno} XNO</span>;
  },
  renderPendingExtra(intent: PendingRemoteIntent) {
    const details = readNanoPaymentDetails(intent.gatewayPayload);
    if (!details) return null;
    return <NanoQrDisplay details={details} />;
  },
  getVerifiedSuccessMessage: () => i18n.t('payment:remoteGateway.paymentReceived', { gateway: GATEWAY }),
};
