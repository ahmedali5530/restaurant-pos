import {apiUrl} from "@/lib/api.service.ts";
import {authHeaders} from "@/lib/session.ts";

export type ChannelName = "email" | "sms" | "whatsapp";

export type ChannelPublicConfig = {
  channel: ChannelName;
  provider: string;
  configured: boolean;
  from?: string;
  host?: string;
  port?: number;
  secure?: boolean;
  username?: string;
  hasPassword?: boolean;
  accountSid?: string;
  hasAuthToken?: boolean;
  apiKey?: string;
  hasApiSecret?: boolean;
  hasAccessKey?: boolean;
  phoneNumberId?: string;
  wabaId?: string;
  hasAccessToken?: boolean;
  url?: string;
  method?: string;
  authHeader?: string;
  extraHeaders?: string;
  bodyTemplate?: string;
  inboundEnabled?: boolean;
  greetingText?: string;
  hoursText?: string;
  helpText?: string;
};

export type WhatsappConversation = {
  id: string;
  phone: string;
  customer?: string | null;
  customer_name?: string | null;
  last_message_at?: string | null;
  last_preview?: string;
  created_at?: string | null;
  unread_count?: number;
  last_read_at?: string | null;
  blocked?: boolean;
  agent_taken?: boolean;
  taken_by?: string | null;
  taken_at?: string | null;
  cart?: Array<{
    name: string;
    quantity: number;
    sizeName?: string;
    unitPrice?: number;
  }>;
};

export type WhatsappMessage = {
  id: string;
  conversation: string;
  direction: "in" | "out";
  body: string;
  provider_message_id?: string | null;
  created_at?: string | null;
};

export type WhatsappConversationOrder = {
  id: string;
  invoice_number?: number | null;
  invoice_display?: string;
  status?: string;
  created_at?: string | null;
  order_type?: string;
  items?: Array<{
    name: string;
    quantity: number;
  }>;
};

export type WhatsappWebStatus =
  | "disconnected"
  | "qr"
  | "connecting"
  | "ready"
  | "auth_failure"
  | "reconnecting";

export type WhatsappWebSession = {
  ok?: boolean;
  status: WhatsappWebStatus | string;
  phone?: string | null;
  pushname?: string | null;
  hasQr?: boolean;
  lastError?: string | null;
  reconnecting?: boolean;
  qr?: string;
};

const jsonHeaders = () => authHeaders({"Content-Type": "application/json"});

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((body as {error?: string}).error || `Request failed (${response.status})`);
  }
  return body as T;
}

export const fetchChannelConfig = async (channel: ChannelName): Promise<ChannelPublicConfig> => {
  const response = await fetch(apiUrl(`/notifications/${channel}`), {headers: authHeaders()});
  return readJson<ChannelPublicConfig>(response);
};

export const saveChannelConfig = async (
  channel: ChannelName,
  payload: Record<string, unknown>,
): Promise<ChannelPublicConfig> => {
  const response = await fetch(apiUrl(`/notifications/${channel}`), {
    method: "PUT",
    headers: jsonHeaders(),
    body: JSON.stringify(payload),
  });
  return readJson<ChannelPublicConfig>(response);
};

export const sendChannelTest = async (channel: ChannelName, to: string): Promise<void> => {
  const response = await fetch(apiUrl(`/notifications/${channel}/test`), {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify({to}),
  });
  await readJson(response);
};

export const fetchWhatsappWebSession = async (): Promise<WhatsappWebSession> => {
  const response = await fetch(apiUrl("/notifications/whatsapp/session"), {headers: authHeaders()});
  return readJson<WhatsappWebSession>(response);
};

export const fetchWhatsappWebQr = async (): Promise<WhatsappWebSession> => {
  const response = await fetch(apiUrl("/notifications/whatsapp/session/qr"), {headers: authHeaders()});
  return readJson<WhatsappWebSession>(response);
};

export const startWhatsappWebSession = async (): Promise<WhatsappWebSession> => {
  const response = await fetch(apiUrl("/notifications/whatsapp/session/start"), {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify({}),
  });
  return readJson<WhatsappWebSession>(response);
};

export const logoutWhatsappWebSession = async (): Promise<WhatsappWebSession> => {
  const response = await fetch(apiUrl("/notifications/whatsapp/session/logout"), {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify({}),
  });
  return readJson<WhatsappWebSession>(response);
};

export const fetchWhatsappConversations = async (): Promise<WhatsappConversation[]> => {
  const response = await fetch(apiUrl("/notifications/whatsapp/conversations"), {headers: authHeaders()});
  const body = await readJson<{conversations?: WhatsappConversation[]}>(response);
  return Array.isArray(body.conversations) ? body.conversations : [];
};

export const fetchWhatsappConversationMessages = async (
  id: string,
): Promise<{conversation: WhatsappConversation; messages: WhatsappMessage[]; orders: WhatsappConversationOrder[]}> => {
  const response = await fetch(
    apiUrl(`/notifications/whatsapp/conversations/${encodeURIComponent(id)}/messages`),
    {headers: authHeaders()},
  );
  const body = await readJson<{
    conversation: WhatsappConversation;
    messages?: WhatsappMessage[];
    orders?: WhatsappConversationOrder[];
  }>(response);
  return {
    conversation: body.conversation,
    messages: Array.isArray(body.messages) ? body.messages : [],
    orders: Array.isArray(body.orders) ? body.orders : [],
  };
};

const conversationAction = async (
  id: string,
  action: string,
  payload?: Record<string, unknown>,
): Promise<WhatsappConversation> => {
  const response = await fetch(
    apiUrl(`/notifications/whatsapp/conversations/${encodeURIComponent(id)}/${action}`),
    {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify(payload || {}),
    },
  );
  const body = await readJson<{conversation: WhatsappConversation}>(response);
  return body.conversation;
};

export const markWhatsappConversationRead = (id: string) => conversationAction(id, "read");

export const takeWhatsappConversation = (id: string, taken: boolean, takenBy?: string) =>
  conversationAction(id, "take", {taken, takenBy});

export const blockWhatsappConversation = (id: string, blocked: boolean) =>
  conversationAction(id, "block", {blocked});

export const attachWhatsappConversationCustomer = (id: string, customer: string) =>
  conversationAction(id, "customer", {customer});

export const replyWhatsappConversation = async (
  id: string,
  body: string,
): Promise<{conversation: WhatsappConversation; messages: WhatsappMessage[]}> => {
  const response = await fetch(
    apiUrl(`/notifications/whatsapp/conversations/${encodeURIComponent(id)}/reply`),
    {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({body}),
    },
  );
  const payload = await readJson<{conversation: WhatsappConversation; messages?: WhatsappMessage[]}>(response);
  return {
    conversation: payload.conversation,
    messages: Array.isArray(payload.messages) ? payload.messages : [],
  };
};

export const whatsappWebhookUrl = (provider: string): string => {
  if (provider === "meta") return apiUrl("/notifications/whatsapp/webhooks/meta");
  if (provider === "twilio") return apiUrl("/notifications/whatsapp/webhooks/twilio");
  return "";
};
