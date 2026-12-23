'use strict';

const { getTwilioTransportConfig } = require('./twilio.store');

function normalizePhone(value) {
  return String(value || '').trim().replace(/[\s()-]/g, '');
}

function whatsappAddress(value) {
  const phone = normalizePhone(value).replace(/^whatsapp:/i, '');
  if (!phone) return '';
  return phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`;
}

async function sendTwilioMessage({ to, body, channel }) {
  const config = await getTwilioTransportConfig();
  const isWhatsapp = channel === 'whatsapp';
  const configured = isWhatsapp ? config.configuredWhatsapp : config.configuredSms;
  if (!configured) {
    const err = new Error(isWhatsapp ? 'Twilio WhatsApp is not configured' : 'Twilio SMS is not configured');
    err.statusCode = 400;
    throw err;
  }
  const destination = isWhatsapp ? whatsappAddress(to) : normalizePhone(to);
  const from = isWhatsapp ? whatsappAddress(config.whatsappFrom) : normalizePhone(config.smsFrom);
  if (!destination) {
    const err = new Error('Missing destination number');
    err.statusCode = 400;
    throw err;
  }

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
  const text = await response.text();
  let payload = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { message: text };
  }
  if (!response.ok) {
    const err = new Error(payload.message || payload.error_message || `Twilio request failed (${response.status})`);
    err.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw err;
  }
  return { sid: payload.sid || null, to: destination };
}

async function sendTwilioBatch({ recipients, body, channel }) {
  const sent = [];
  const failed = [];
  for (const to of recipients) {
    try {
      const result = await sendTwilioMessage({ to, body, channel });
      sent.push(result.to);
    } catch (error) {
      failed.push({ to, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return { sent, failed };
}

module.exports = {
  sendTwilioMessage,
  sendTwilioBatch,
  normalizePhone,
  whatsappAddress,
};
