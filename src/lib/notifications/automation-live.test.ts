import {describe, expect, it} from "vitest";
import {AUTOMATION_LIVE_KIND_SET, AUTOMATION_LIVE_KINDS} from "@/lib/notifications/automation-live.ts";

describe("automation live kinds", () => {
  it("lists the always-on operations", () => {
    expect([...AUTOMATION_LIVE_KINDS]).toEqual([
      "sync_conflicts",
      "purchase_reorder",
      "stock_availability",
      "excessive_staff_actions",
      "anomaly_detection",
    ]);
    expect(AUTOMATION_LIVE_KIND_SET.has("purchase_reorder")).toBe(true);
    expect(AUTOMATION_LIVE_KIND_SET.has("schedule")).toBe(false);
  });
});
