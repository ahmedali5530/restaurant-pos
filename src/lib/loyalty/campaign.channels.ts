import type { CampaignChannel, LoyaltyCampaign } from "@/api/model/loyalty.ts";

export const CAMPAIGN_CHANNELS: CampaignChannel[] = ["sms", "email", "whatsapp"];

export function campaignChannels(
  campaign: Pick<LoyaltyCampaign, "channel" | "channels"> | null | undefined,
): CampaignChannel[] {
  const fromList = Array.isArray(campaign?.channels)
    ? campaign!.channels.filter((value): value is CampaignChannel => CAMPAIGN_CHANNELS.includes(value as CampaignChannel))
    : [];
  if (fromList.length) return Array.from(new Set(fromList));
  if (campaign?.channel && CAMPAIGN_CHANNELS.includes(campaign.channel)) return [campaign.channel];
  return [];
}
