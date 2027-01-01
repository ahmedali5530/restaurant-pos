'use strict';

const { getChannelTransportConfig } = require('./channel.store');
const { assertPublicHttpsUrl, assertLanHttpUrl, WHATSAPP_LAN_OPTIONS } = require('./safe-url');
const { markdownToWhatsappText } = require('./markdown-whatsapp');

function normalizePhone(value) {
  return String(value || '').trim().replace(/[\s()-]/g, '');
}

function whatsappAddress(value) {
  const phone = normalizePhone(value).replace(/^whatsapp:/i, '');
  if (!phone) return '';
  return phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`;
}

function digitsOnly(value) {
  return normalizePhone(value).replace(/^\+/, '').replace(/^whatsapp:/i, '');
}

function httpError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode });
}

async function readResponse(response) {
  const text = await response.text();
  let payload = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { message: text };
  }
  return { text, payload };
}

async function sendTwilio({ config, to, body, channel }) {
  const isWhatsapp = channel === 'whatsapp';
  const destination = isWhatsapp ? whatsappAddress(to) : normalizePhone(to);
  const from = isWhatsapp ? whatsappAddress(config.from) : normalizePhone(config.from);
  if (!destination) throw httpError('Missing destination number', 400);
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.accountSid)}/Messages.json`;
  const params = new URLSearchParams({
    To: destination,
    From: from,
    Body: String(body || '').slice(0, 1600),
  });
  const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
    redirect: 'error',
  });
  const { payload } = await readResponse(response);
  if (!response.ok) {
    throw httpError(payload.message || payload.error_message || `Twilio request failed (${response.status})`, response.status >= 400 && response.status < 500 ? 400 : 502);
  }
  return { sid: payload.sid || null, to: destination };
}

async function sendVonage({ config, to, body }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const response = await fetch('https://rest.nexmo.com/sms/json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      from: config.from,
      to: destination.replace(/^\+/, ''),
      text: String(body || '').slice(0, 1600),
    }),
    redirect: 'error',
  });
  const { payload } = await readResponse(response);
  const first = Array.isArray(payload.messages) ? payload.messages[0] : null;
  if (!response.ok || (first && String(first.status) !== '0')) {
    throw httpError(first?.['error-text'] || payload.message || `Vonage request failed (${response.status})`, 502);
  }
  return { sid: first?.['message-id'] || null, to: destination };
}

async function sendMessageBird({ config, to, body }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const response = await fetch('https://rest.messagebird.com/messages', {
    method: 'POST',
    headers: {
      Authorization: `AccessKey ${config.accessKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      originator: config.from,
      recipients: [destination.replace(/^\+/, '')],
      body: String(body || '').slice(0, 1600),
    }),
    redirect: 'error',
  });
  const { payload } = await readResponse(response);
  if (!response.ok) {
    const detail = Array.isArray(payload.errors) ? payload.errors[0]?.description : payload.message;
    throw httpError(detail || `MessageBird request failed (${response.status})`, 502);
  }
  return { sid: payload.id || null, to: destination };
}

async function sendMeta({ config, to, body, template }) {
  const destination = digitsOnly(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(config.phoneNumberId)}/messages`;
  const templateName = String(template || '').trim();
  const message = templateName
    ? {
        messaging_product: 'whatsapp',
        to: destination,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en' },
          ...(String(body || '').trim()
            ? { components: [{ type: 'body', parameters: [{ type: 'text', text: String(body).slice(0, 1024) }] }] }
            : {}),
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: destination,
        type: 'text',
        text: { body: String(body || '').slice(0, 4096) },
      };
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
    redirect: 'error',
  });
  const { payload } = await readResponse(response);
  if (!response.ok) {
    throw httpError(payload.error?.message || `Meta WhatsApp request failed (${response.status})`, 502);
  }
  return { sid: payload.messages?.[0]?.id || null, to: destination };
}

function applyTemplate(template, vars) {
  return String(template || '').replace(/\{\{\s*(to|body|from)\s*\}\}/g, (_, key) => String(vars[key] ?? ''));
}

async function sendAndroid({ config, to, body }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const message = String(body || '').trim();
  if (!message) throw httpError('Missing SMS body', 400);
  const key = String(config.authToken || '').trim().replace(/^Bearer\s+/i, '');
  if (!key) throw httpError('POSR SMS Gateway API key is not configured', 400);
  const origin = await assertLanHttpUrl(config.url);
  const response = await fetch(`${origin}/api/sms/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: destination,
      message,
    }),
    redirect: 'error',
  });
  const { payload, text } = await readResponse(response);
  if (!response.ok || payload.success === false) {
    const detail = payload.error || payload.message || text.slice(0, 300);
    const status = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw httpError(detail || `POSR SMS Gateway request failed (${response.status})`, status);
  }
  return { sid: payload.messageId || null, to: destination };
}

function bearerToken(value) {
  return String(value || '').trim().replace(/^Bearer\s+/i, '');
}

function whatsappGatewayTokens(config, options = {}) {
  const tokens = [];
  const apiKey = bearerToken(config?.authToken);
  const sessionToken = bearerToken(options.sessionToken);
  if (apiKey) tokens.push(apiKey);
  if (sessionToken && sessionToken !== apiKey) tokens.push(sessionToken);
  return tokens;
}

async function whatsappGatewayRequest(config, path, options = {}) {
  const tokens = whatsappGatewayTokens(config, options);
  if (!tokens.length) throw httpError('WhatsApp Web gateway API key is not configured', 400);
  const origin = await assertLanHttpUrl(config.url, WHATSAPP_LAN_OPTIONS);
  let lastFailure = null;
  for (let index = 0; index < tokens.length; index += 1) {
    const response = await fetch(`${origin}${path}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${tokens[index]}`,
        'Content-Type': 'application/json',
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      redirect: 'error',
    });
    const { payload, text } = await readResponse(response);
    if (response.ok && payload.ok !== false) {
      return payload;
    }
    const detail = payload.error || payload.message || text.slice(0, 300);
    lastFailure = { response, detail };
    if (response.status === 401 && index < tokens.length - 1) {
      continue;
    }
    break;
  }
  const statusCode = lastFailure.response.status;
  if (statusCode === 401) {
    throw httpError('WhatsApp gateway authentication failed', 502);
  }
  const status = statusCode >= 400 && statusCode < 500 ? statusCode : 502;
  throw httpError(lastFailure.detail || `WhatsApp Web gateway request failed (${statusCode})`, status);
}

async function sendWeb({ config, to, body, sessionToken }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const message = String(body || '').trim();
  if (!message) throw httpError('Missing WhatsApp body', 400);
  const payload = await whatsappGatewayRequest(config, '/messages/send', {
    method: 'POST',
    body: { to: destination, body: message },
    sessionToken,
  });
  return { sid: payload.sid || null, to: payload.to || destination };
}

async function sendCustom({ config, to, body }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const url = await assertPublicHttpsUrl(config.url);
  const headers = {
    'Content-Type': 'application/json',
  };
  if (config.authToken) {
    headers[config.authHeader || 'Authorization'] = config.authToken;
  }
  const extra = (() => {
    try {
      const parsed = JSON.parse(config.extraHeaders || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  })();
  for (const [key, value] of Object.entries(extra)) {
    if (key) headers[key] = String(value);
  }
  const payload = applyTemplate(config.bodyTemplate, {
    to: destination,
    body: String(body || ''),
    from: config.from || '',
  });
  const method = config.method === 'GET' ? 'GET' : 'POST';
  const target = method === 'GET'
    ? `${url}${url.includes('?') ? '&' : '?'}to=${encodeURIComponent(destination)}&body=${encodeURIComponent(String(body || ''))}`
    : url;
  const response = await fetch(target, {
    method,
    headers,
    body: method === 'GET' ? undefined : payload,
    redirect: 'error',
  });
  const { text } = await readResponse(response);
  if (!response.ok) {
    throw httpError(text.slice(0, 300) || `Custom provider request failed (${response.status})`, 502);
  }
  return { sid: null, to: destination };
}

async function sendChannelMessage({ channel, to, body, title, sessionToken, template }) {
  const config = await getChannelTransportConfig(channel);
  if (!config.configured) {
    throw httpError(channel === 'whatsapp' ? 'WhatsApp is not configured' : 'SMS is not configured', 400);
  }
  const text = channel === 'whatsapp'
    ? await markdownToWhatsappText(body, { title })
    : body;
  if (config.provider === 'twilio') return sendTwilio({ config, to, body: text, channel });
  if (channel === 'sms' && config.provider === 'vonage') return sendVonage({ config, to, body: text });
  if (channel === 'sms' && config.provider === 'messagebird') return sendMessageBird({ config, to, body: text });
  if (channel === 'sms' && config.provider === 'android') return sendAndroid({ config, to, body: text });
  if (channel === 'whatsapp' && config.provider === 'meta') return sendMeta({ config, to, body: text, template });
  if (channel === 'whatsapp' && config.provider === 'web') return sendWeb({ config, to, body: text, sessionToken });
  if (config.provider === 'custom') return sendCustom({ config, to, body: text });
  throw httpError(`Unsupported ${channel} provider`, 400);
}

async function sendSms({ to, body }) {
  return sendChannelMessage({ channel: 'sms', to, body });
}

async function sendWhatsapp({ to, body, title, sessionToken, template }) {
  return sendChannelMessage({ channel: 'whatsapp', to, body, title, sessionToken, template });
}

async function sendMetaVoice({ config, to, audioBase64, mimeType }) {
  const destination = digitsOnly(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const buffer = Buffer.from(String(audioBase64 || ''), 'base64');
  if (!buffer.length) throw httpError('Missing voice audio', 400);
  const form = new FormData();
  form.set('messaging_product', 'whatsapp');
  form.set('type', mimeType || 'audio/ogg');
  form.set('file', new Blob([buffer], { type: mimeType || 'audio/ogg' }), 'reply.ogg');
  const upload = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(config.phoneNumberId)}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.accessToken}` },
    body: form,
    redirect: 'error',
  });
  const uploaded = await readResponse(upload);
  if (!upload.ok || !uploaded.payload.id) {
    throw httpError(uploaded.payload.error?.message || 'Meta media upload failed', 502);
  }
  const response = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(config.phoneNumberId)}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: destination,
      type: 'audio',
      audio: { id: uploaded.payload.id, voice: true },
    }),
    redirect: 'error',
  });
  const { payload } = await readResponse(response);
  if (!response.ok) {
    throw httpError(payload.error?.message || `Meta WhatsApp voice request failed (${response.status})`, 502);
  }
  return { sid: payload.messages?.[0]?.id || null, to: destination };
}

async function sendWebVoice({ config, to, audioBase64, mimeType, sessionToken }) {
  const destination = normalizePhone(to);
  if (!destination) throw httpError('Missing destination number', 400);
  const payload = await whatsappGatewayRequest(config, '/messages/send-voice', {
    method: 'POST',
    body: { to: destination, audioBase64, mimeType: mimeType || 'audio/ogg' },
    sessionToken,
  });
  return { sid: payload.sid || null, to: payload.to || destination };
}

async function sendWhatsappVoice({ to, audioBase64, mimeType, sessionToken }) {
  const config = await getChannelTransportConfig('whatsapp');
  if (!config.configured) throw httpError('WhatsApp is not configured', 400);
  if (config.provider === 'meta') return sendMetaVoice({ config, to, audioBase64, mimeType });
  if (config.provider === 'web') return sendWebVoice({ config, to, audioBase64, mimeType, sessionToken });
  return { sid: null, skipped: true, reason: 'voice_unsupported_provider' };
}

module.exports = {
  sendSms,
  sendWhatsapp,
  sendWhatsappVoice,
  sendChannelMessage,
  whatsappGatewayRequest,
  whatsappGatewayTokens,
  normalizePhone,
  whatsappAddress,
};
