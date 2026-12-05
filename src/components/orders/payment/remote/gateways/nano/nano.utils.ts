export const NANO_POLL_INTERVAL_MS = 5000;
export const NANO_POLL_MAX_ATTEMPTS = 120;

export type NanoPaymentDetails = {
  address: string;
  amountRaw: string;
  amountXno: string;
  uri: string;
};

/**
 * Reads the display fields the payment server returns in gatewayPayload for a
 * Nano intent. Amounts stay strings (raw is up to 39 digits, beyond float
 * precision). Returns null if the payload is not a well-formed Nano intent.
 */
export function readNanoPaymentDetails(
  payload: Record<string, unknown> | undefined | null,
): NanoPaymentDetails | null {
  if (!payload) return null;
  const { address, amountRaw, amountXno, uri } = payload;
  if (
    typeof address !== "string" ||
    !address.startsWith("nano_") ||
    typeof amountRaw !== "string" ||
    !/^\d+$/.test(amountRaw) ||
    typeof amountXno !== "string" ||
    !/^\d+(\.\d+)?$/.test(amountXno) ||
    typeof uri !== "string" ||
    uri !== `nano:${address}?amount=${amountRaw}`
  ) {
    return null;
  }
  return { address, amountRaw, amountXno, uri };
}
