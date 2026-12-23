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
