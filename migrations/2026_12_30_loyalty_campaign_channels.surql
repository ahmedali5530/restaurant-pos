-- Campaigns can send on more than one channel. Keep `channel` as the first
-- selected value so older readers still see a single destination type.
DEFINE FIELD IF NOT EXISTS channels ON loyalty_campaign TYPE none | array<string> | null DEFAULT [];
UPDATE loyalty_campaign SET channels = [channel] WHERE channels IS NONE OR array::len(channels) = 0;

DEFINE FIELD IF NOT EXISTS channel ON loyalty_campaign_recipient TYPE none | string | null;
