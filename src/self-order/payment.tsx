import { useEffect, useMemo, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';

interface StripePayProps {
  publishableKey: string;
  clientSecret: string;
  returnUrl: string;
  amountLabel: string;
  busy: boolean;
  onPaid: () => void;
  onError: (message: string) => void;
}

function StripeForm({ returnUrl, amountLabel, busy, onPaid, onError }: Omit<StripePayProps, 'publishableKey' | 'clientSecret'>) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  const pay = async () => {
    if (!stripe || !elements) return;
    setSubmitting(true);
    try {
      // Methods needing a redirect (3-D Secure, wallets) come back to `returnUrl`,
      // where the app confirms the checkout on load.
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
        confirmParams: { return_url: returnUrl },
      });
      if (error) {
        onError(error.message || 'Payment failed. Please try again.');
        return;
      }
      // Only release the order once funds are guaranteed. `processing` is
      // transient and can still fail — releasing there would send food to the
      // kitchen for a payment that never settles.
      if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'requires_capture')) {
        onPaid();
      } else if (paymentIntent?.status === 'processing') {
        onError('Your bank is still processing this payment. Please wait a moment and try again — if you were charged, ask a staff member.');
      } else {
        onError(`Payment not completed (${paymentIntent?.status ?? 'unknown'}).`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PaymentElement />
      <button
        disabled={!stripe || !elements || submitting || busy}
        onClick={pay}
        className="so-btn-primary"
      >
        <span>{submitting ? 'Processing…' : 'Pay now'}</span>
        <span className="tabular-nums text-[color:var(--so-gold-soft)]">{amountLabel}</span>
      </button>
    </div>
  );
}

export function StripePay({ publishableKey, clientSecret, ...rest }: StripePayProps) {
  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);
  if (!stripePromise || !clientSecret) {
    return <p className="text-sm text-danger-800">Card payment is not set up correctly. Please ask a staff member.</p>;
  }
  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: 'flat',
          variables: {
            colorPrimary: '#17140f',
            colorBackground: '#fffdf9',
            colorText: '#17140f',
            colorTextSecondary: '#7c7163',
            colorDanger: '#a4552f',
            borderRadius: '14px',
            fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          },
          rules: {
            '.Input': { border: '1px solid #e6dccb', boxShadow: 'none' },
            '.Input:focus': { border: '1px solid #b8955a', boxShadow: '0 0 0 3px rgba(184,149,90,0.18)' },
            '.Tab': { border: '1px solid #e6dccb' },
            '.Tab--selected': { borderColor: '#17140f' },
          },
        },      }}
    >
      <StripeForm {...rest} />
    </Elements>
  );
}

export function PaypalPay({
  clientId,
  orderId,
  currency,
  onApproved,
  onError,
}: {
  clientId: string;
  orderId: string;
  currency: string;
  onApproved: () => void;
  onError: (message: string) => void;
}) {
  if (!clientId) {
    return <p className="text-sm text-danger-800">PayPal is not set up correctly. Please ask a staff member.</p>;
  }
  return (
    <PayPalScriptProvider options={{ clientId, currency, intent: 'capture', vault: false }}>
      <PayPalButtons
        style={{ layout: 'vertical', shape: 'rect', label: 'pay' }}
        createOrder={() => Promise.resolve(orderId)}
        onApprove={async () => onApproved()}
        onError={(err) => onError(err instanceof Error ? err.message : 'PayPal payment failed. Please try again.')}
      />
    </PayPalScriptProvider>
  );
}

type RemotePayProps = {
  gateway: string;
  payment: {
    intentId: string;
    clientToken: string | null;
    paymentUrl?: string | null;
    gatewayPayload?: Record<string, unknown> | null;
  };
  amountLabel: string;
  busy: boolean;
  onPaid: (extra?: { paymentId?: string; payload?: Record<string, unknown> }) => void;
  onError: (message: string) => void;
  onPollConfirm: () => Promise<boolean>;
};

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

function loadRazorpayScript(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () =>
        window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to load')),
      );
      existing.addEventListener('error', () => reject(new Error('Razorpay failed to load')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () =>
      window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to load'));
    script.onerror = () => reject(new Error('Razorpay failed to load'));
    document.body.appendChild(script);
  });
}

function usePaymentPoll(onPollConfirm: () => Promise<boolean>, onError: (message: string) => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let attempts = 0;
    const tick = async () => {
      if (cancelled) return;
      attempts += 1;
      try {
        const done = await onPollConfirm();
        if (done || cancelled) return;
      } catch (err) {
        if (attempts >= 40) {
          onError(err instanceof Error ? err.message : 'Payment was not confirmed. Please try again.');
          return;
        }
      }
      if (!cancelled) window.setTimeout(tick, attempts < 10 ? 2500 : 4000);
    };
    const timer = window.setTimeout(tick, 2500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, onPollConfirm, onError]);
}

/** Telebirr QR / JazzCash redirect / M-Pesa wait / Razorpay checkout / generic paymentUrl. */
export function RemotePay({ gateway, payment, amountLabel, busy, onPaid, onError, onPollConfirm }: RemotePayProps) {
  const [opening, setOpening] = useState(false);
  const paymentUrl = payment.paymentUrl || null;
  const poll = gateway === 'mpesa' || gateway === 'telebirr' || gateway === 'jazzcash' || (!!paymentUrl && gateway !== 'razorpay');
  usePaymentPoll(onPollConfirm, onError, poll && !busy);

  if (gateway === 'mpesa') {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--so-line)] bg-[color:var(--so-card)] p-4">
        <p className="text-sm text-[color:var(--so-ink)]">
          Check your phone for the M-Pesa prompt{payment.clientToken ? ` (${payment.clientToken})` : ''}. Approve it to finish.
        </p>
        <p className="so-serif text-center text-lg italic text-[color:var(--so-muted)]">
          {busy ? 'Sending your order…' : 'Waiting for payment…'}
        </p>
        <button className="so-btn-primary" disabled={busy} onClick={() => onPaid()}>
          <span>I’ve paid</span>
          <span className="tabular-nums text-[color:var(--so-gold-soft)]">{amountLabel}</span>
        </button>
      </div>
    );
  }

  if (gateway === 'telebirr' && paymentUrl) {
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(paymentUrl)}`;
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[color:var(--so-line)] bg-[color:var(--so-card)] p-4">
        <p className="text-center text-sm text-[color:var(--so-ink)]">Scan with Telebirr to pay</p>
        <img src={qrSrc} alt="Telebirr payment QR" width={220} height={220} className="rounded-xl bg-white p-2" />
        <p className="so-serif text-center text-lg italic text-[color:var(--so-muted)]">
          {busy ? 'Sending your order…' : 'Waiting for payment…'}
        </p>
        <button className="so-btn-primary w-full" disabled={busy} onClick={() => onPaid()}>
          <span>I’ve paid</span>
          <span className="tabular-nums text-[color:var(--so-gold-soft)]">{amountLabel}</span>
        </button>
      </div>
    );
  }

  if (gateway === 'razorpay') {
    const keyId = typeof payment.gatewayPayload?.keyId === 'string' ? payment.gatewayPayload.keyId : '';
    const pay = async () => {
      if (!keyId) {
        onError('Razorpay is not set up correctly. Please ask a staff member.');
        return;
      }
      setOpening(true);
      try {
        const Razorpay = await loadRazorpayScript();
        const checkout = new Razorpay({
          key: keyId,
          amount: payment.gatewayPayload?.amount,
          currency: payment.gatewayPayload?.currency || 'INR',
          order_id: payment.intentId,
          handler: (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            onPaid({
              paymentId: response.razorpay_payment_id,
              payload: { signature: response.razorpay_signature },
            });
          },
        });
        checkout.on('payment.failed', (response) => {
          onError(response?.error?.description || 'Razorpay payment failed. Please try again.');
        });
        checkout.open();
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Could not open Razorpay.');
      } finally {
        setOpening(false);
      }
    };
    return (
      <button className="so-btn-primary" disabled={busy || opening || !keyId} onClick={pay}>
        <span>{opening ? 'Opening…' : 'Pay with Razorpay'}</span>
        <span className="tabular-nums text-[color:var(--so-gold-soft)]">{amountLabel}</span>
      </button>
    );
  }

  if (paymentUrl) {
    return (
      <div className="flex flex-col gap-3">
        <button
          className="so-btn-primary"
          disabled={busy}
          onClick={() => {
            window.open(paymentUrl, '_blank', 'noopener,noreferrer');
          }}
        >
          <span>{gateway === 'jazzcash' ? 'Open JazzCash' : 'Open payment page'}</span>
          <span className="tabular-nums text-[color:var(--so-gold-soft)]">{amountLabel}</span>
        </button>
        <p className="so-serif text-center text-lg italic text-[color:var(--so-muted)]">
          {busy ? 'Sending your order…' : 'Complete payment, then confirm below.'}
        </p>
        <button className="so-btn-ghost" disabled={busy} onClick={() => onPaid()}>
          I’ve paid — continue
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#e2b8a3] bg-[#f8e9e1] p-4 text-sm text-[#7a3517]">
      <p>We couldn’t start this payment. Please choose another method, or ask a staff member to take your order.</p>
    </div>
  );
}
