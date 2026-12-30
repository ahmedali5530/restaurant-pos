import { ID, Name } from "@/api/model/common.ts";
import { Customer } from "@/api/model/customer.ts";

export interface LoyaltyProgram extends ID {
  name: string;
  earn_points_per_currency: number;
  min_redeem_points: number;
  card_prefix: string;
  google_review_url?: string | null;
  is_active: boolean;
  updated_at?: string;
}

export interface CustomerGroup extends ID, Name {
  slug: string;
  created_at?: string;
}

export type LoyaltyTransactionType = "earn" | "redeem" | "adjust" | "reverse";

export interface LoyaltyTransaction extends ID {
  customer: string | Customer;
  type: LoyaltyTransactionType;
  points: number;
  balance_after: number;
  order?: string | null;
  payment?: string | null;
  amount?: number | null;
  description?: string | null;
  created_at?: string;
}

export type FeedbackFieldType =
  | "stars"
  | "nps"
  | "single"
  | "multi"
  | "text"
  | "textarea"
  | "yesno";

export interface FeedbackField {
  id: string;
  type: FeedbackFieldType;
  label: string;
  required?: boolean;
  options?: string[];
}

export interface FeedbackForm extends ID, Name {
  token: string;
  enabled: boolean;
  fields: FeedbackField[];
  thank_you?: string | null;
  google_review_url?: string | null;
  ask_table?: boolean;
  print_on_receipt?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FeedbackResponse extends ID {
  form: string | FeedbackForm;
  answers: Record<string, unknown>;
  rating?: number | null;
  table_number?: string | null;
  created_at?: string;
}

export type CampaignChannel = "sms" | "email" | "whatsapp";
export type CampaignStatus = "draft" | "sending" | "sent" | "failed";

export interface LoyaltyCampaign extends ID, Name {
  group?: string | CustomerGroup | null;
  channel: CampaignChannel;
  channels?: CampaignChannel[] | null;
  body: string;
  subject?: string | null;
  whatsapp_template?: string | null;
  status: CampaignStatus;
  sent_count?: number;
  failed_count?: number;
  created_at?: string;
  sent_at?: string | null;
}

export const DEFAULT_LOYALTY_PROGRAM: LoyaltyProgram = {
  id: "loyalty_program:default",
  name: "Loyalty",
  earn_points_per_currency: 1,
  min_redeem_points: 0,
  card_prefix: "LC",
  google_review_url: null,
  is_active: true,
};

export const DEFAULT_POINTS_PER_CURRENCY_UNIT = 100;
