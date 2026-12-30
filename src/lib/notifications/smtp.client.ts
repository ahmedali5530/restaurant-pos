import {fetchChannelConfig, saveChannelConfig, sendChannelTest} from "@/lib/notifications/channel.client.ts";
import {apiUrl} from "@/lib/api.service.ts";
import {authHeaders} from "@/lib/session.ts";

export type SmtpPublicConfig = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  from: string;
  configured: boolean;
  hasPassword: boolean;
  provider?: string;
};

export const fetchSmtpConfig = async (): Promise<SmtpPublicConfig> => {
  const config = await fetchChannelConfig("email");
  return {
    host: String(config.host || ""),
    port: Number(config.port) || 587,
    secure: Boolean(config.secure),
    username: String(config.username || ""),
    from: String(config.from || ""),
    configured: Boolean(config.configured),
    hasPassword: Boolean(config.hasPassword),
    provider: config.provider,
  };
};

export const saveSmtpConfig = async (payload: {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password?: string;
  from: string;
  provider?: string;
}): Promise<SmtpPublicConfig> => {
  await saveChannelConfig("email", payload);
  return fetchSmtpConfig();
};

export const sendSmtpTest = async (to: string): Promise<void> => {
  await sendChannelTest("email", to);
};

const jsonHeaders = () => authHeaders({"Content-Type": "application/json"});

export const sendNotificationEmail = async (payload: {
  to: string[];
  subject: string;
  text: string;
}): Promise<{sent: string[]; failed: Array<{to: string; error: string}>}> => {
  const response = await fetch(apiUrl("/notifications/email"), {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((body as {error?: string}).error || `Request failed (${response.status})`);
  }
  return body as {sent: string[]; failed: Array<{to: string; error: string}>};
};
