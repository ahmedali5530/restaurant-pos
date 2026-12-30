import { describe, expect, it } from "vitest";
import {
  campaignEligible,
  cardLookupValue,
  currencyFromPoints,
  earnPointsForAmount,
  loyaltySettleTotals,
  maxRedeemCurrency,
  pointsFromCurrency,
  refundLoyaltyDelta,
  renderCampaignBody,
  slugifyGroup,
} from "@/lib/loyalty/points.ts";

describe("loyalty points conversion", () => {
  it("converts points and currency at the tender rate", () => {
    expect(currencyFromPoints(250, 100)).toBe(2.5);
    expect(pointsFromCurrency(2.5, 100)).toBe(250);
  });

  it("earns only on the paid currency amount", () => {
    expect(earnPointsForAmount(20, 1)).toBe(20);
    expect(earnPointsForAmount(20.9, 1)).toBe(20);
    expect(earnPointsForAmount(0, 1)).toBe(0);
  });

  it("caps redeem by remaining due and wallet", () => {
    expect(maxRedeemCurrency(150, 100, 10)).toBe(1.5);
    expect(maxRedeemCurrency(500, 100, 2)).toBe(2);
  });

  it("earns only on cash and card, excluding points tender", () => {
    const totals = loyaltySettleTotals(
      [
        { amount: 8, isPoints: false },
        { amount: 2, isPoints: true, pointsSpent: 200 },
      ],
      1,
    );
    expect(totals.redeemed).toBe(200);
    expect(totals.earnBase).toBe(8);
    expect(totals.earned).toBe(8);
  });

  it("reverses earned points and restores redeemed points on a full refund", () => {
    expect(refundLoyaltyDelta({ earned: 8, redeemed: 200, refundRatio: 1, fullRefund: true })).toEqual({
      reverseEarn: 8,
      restoreRedeem: 200,
    });
    expect(refundLoyaltyDelta({ earned: 8, redeemed: 200, refundRatio: 0.5, fullRefund: false })).toEqual({
      reverseEarn: 4,
      restoreRedeem: 0,
    });
  });

  it("strips the loyalty card QR prefix", () => {
    expect(cardLookupValue("LOYALTY:LC123456")).toBe("LC123456");
  });
});

describe("loyalty groups and campaigns", () => {
  it("slugifies group names for discount tags", () => {
    expect(slugifyGroup("VIP Guests")).toBe("vip-guests");
  });

  it("skips customers without consent or a matching destination", () => {
    expect(campaignEligible({ marketing_opt_in: false, phone: "123" }, "sms")).toBe(false);
    expect(campaignEligible({ marketing_opt_in: true, phone: "123" }, "sms")).toBe(true);
    expect(campaignEligible({ marketing_opt_in: true, email: "" }, "email")).toBe(false);
    expect(
      campaignEligible(
        { marketing_opt_in: true, phone: "123", groups: ["customer_group:vip"] },
        "whatsapp",
        "customer_group:staff",
      ),
    ).toBe(false);
  });

  it("fills campaign placeholders", () => {
    expect(renderCampaignBody("Hi {{name}}, you have {{points}} points", { name: "Ada", points: 12 })).toBe(
      "Hi Ada, you have 12 points",
    );
  });
});
