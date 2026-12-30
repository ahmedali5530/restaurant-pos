import { describe, expect, it } from "vitest";
import { campaignChannels } from "@/lib/loyalty/campaign.channels.ts";

describe("campaign channels", () => {
  it("prefers the channels list and falls back to the legacy channel", () => {
    expect(campaignChannels({ channel: "sms", channels: ["email", "whatsapp"] })).toEqual(["email", "whatsapp"]);
    expect(campaignChannels({ channel: "sms" })).toEqual(["sms"]);
    expect(campaignChannels({ channel: "sms", channels: [] })).toEqual(["sms"]);
  });
});
