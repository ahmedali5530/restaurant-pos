import { describe, expect, it } from "vitest";
import { readNanoPaymentDetails } from "@/components/orders/payment/remote/gateways/nano/nano.utils.ts";

const ADDRESS = "nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3";
const RAW = "12500000000000000000000424242";

describe("readNanoPaymentDetails", () => {
  it("accepts a well-formed payload and keeps raw as a string", () => {
    const details = readNanoPaymentDetails({
      address: ADDRESS,
      amountRaw: RAW,
      amountXno: "0.0000125000000000000000424242",
      uri: `nano:${ADDRESS}?amount=${RAW}`,
    });
    expect(details?.amountRaw).toBe(RAW);
    expect(details?.uri).toBe(`nano:${ADDRESS}?amount=${RAW}`);
  });

  it("rejects payloads whose URI does not match the address/amount shown", () => {
    expect(
      readNanoPaymentDetails({
        address: ADDRESS,
        amountRaw: RAW,
        amountXno: "1",
        uri: `nano:${ADDRESS}?amount=1`,
      }),
    ).toBeNull();
  });

  it("rejects numeric (float) amounts and missing payloads", () => {
    expect(
      readNanoPaymentDetails({
        address: ADDRESS,
        amountRaw: 1.25e28,
        amountXno: "1",
        uri: `nano:${ADDRESS}?amount=1.25e28`,
      }),
    ).toBeNull();
    expect(readNanoPaymentDetails(undefined)).toBeNull();
  });
});
