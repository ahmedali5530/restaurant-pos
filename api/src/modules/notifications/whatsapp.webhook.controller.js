'use strict';

const logger = require('../../lib/logger');
const { getChannelTransportConfig } = require('./channel.store');
const { receiveInboundText } = require('./whatsapp.inbound.receive');
const {
  verifyMetaChallenge,
  verifyMetaSignature,
  verifyTwilioSignature,
  requestPublicUrl,
  extractSidecarApiKey,
  verifySidecarApiKey,
} = require('./whatsapp.webhook.signature');

function digitsOnly(value) {
  return String(value || '')
    .trim()
    .replace(/^whatsapp:/i, '')
    .replace(/[\s()-]/g, '')
    .replace(/^\+/, '')
    .replace(/\D/g, '');
}

function extractMetaInboundMessages(payload) {
  const out = [];
  const entries = Array.isArray(payload && payload.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry && entry.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = (change && change.value) || {};
      const contacts = Array.isArray(value.contacts) ? value.contacts : [];
      const nameByWa = new Map(
        contacts.map((contact) => [String(contact.wa_id || ''), contact.profile && contact.profile.name]),
      );
      const ourNumber = digitsOnly(value.metadata && value.metadata.display_phone_number);
      const messages = Array.isArray(value.messages) ? value.messages : [];
      for (const message of messages) {
        const from = String(message.from || '').trim();
        const id = String(message.id || '').trim();
        if (!from || !id) continue;
        if (ourNumber && digitsOnly(from) === ourNumber) continue;
        if (!message.type || message.type === 'text') {
          const body = String((message.text && message.text.body) || '').trim();
          if (!body) continue;
          out.push({
            from,
            body,
            id,
            customerName: nameByWa.get(from) || undefined,
          });
          continue;
        }
        if (message.type === 'location' && message.location) {
          const latitude = Number(message.location.latitude);
          const longitude = Number(message.location.longitude);
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
          out.push({
            from,
            body: '',
            id,
            latitude,
            longitude,
            locationName: String(message.location.name || '').trim() || undefined,
            locationAddress: String(message.location.address || '').trim() || undefined,
            customerName: nameByWa.get(from) || undefined,
          });
          continue;
        }
        if (message.type === 'audio' || message.type === 'voice') {
          const media = message.audio || message.voice || {};
          const mediaId = String(media.id || '').trim();
          if (!mediaId) continue;
          out.push({
            from,
            body: '',
            id,
            mediaId,
            mimeType: media.mime_type || 'audio/ogg',
            customerName: nameByWa.get(from) || undefined,
          });
        }
      }
    }
  }
  return out;
}

function extractTwilioInbound(params = {}, ourFrom) {
  const status = String(params.SmsStatus || params.MessageStatus || '').trim().toLowerCase();
  if (status && status !== 'received') return null;
  const from = String(params.From || '').trim();
  const body = String(params.Body || '').trim();
  const id = String(params.MessageSid || params.SmsSid || params.SmsMessageSid || '').trim();
  const mediaUrl = String(params.MediaUrl0 || '').trim();
  const mimeType = String(params.MediaContentType0 || '').trim();
  const isAudio = Boolean(mediaUrl && (!mimeType || mimeType.startsWith('audio/')));
  const latitude = params.Latitude === undefined || params.Latitude === '' ? NaN : Number(params.Latitude);
  const longitude = params.Longitude === undefined || params.Longitude === '' ? NaN : Number(params.Longitude);
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
  if (!from || !id) return null;
  if (!body && !isAudio && !hasLocation) return null;
  const ourNumber = digitsOnly(ourFrom);
  if (ourNumber && digitsOnly(from) === ourNumber) return null;
  const customerName = String(params.ProfileName || '').trim() || undefined;
  return {
    from,
    body,
    id,
    customerName,
    ...(isAudio && !body ? { mediaUrl, mimeType: mimeType || 'audio/ogg' } : {}),
    ...(hasLocation ? {
      latitude,
      longitude,
      locationName: String(params.Label || '').trim() || undefined,
      locationAddress: String(params.Address || '').trim() || undefined,
    } : {}),
  };
}

function rawBodyOf(req) {
  if (req.rawBody) return req.rawBody;
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  return Buffer.from(JSON.stringify(req.body || {}), 'utf8');
}

function parsedJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try {
    return JSON.parse(rawBodyOf(req).toString('utf8') || '{}');
  } catch {
    return {};
  }
}

async function persistMany(provider, messages) {
  const results = [];
  for (const message of messages) {
    try {
      results.push(await receiveInboundText({ provider, ...message }));
    } catch (err) {
      logger.warn('notifications.whatsapp.inbound', 'Failed to store inbound message', {
        provider,
        id: message.id,
        error: err.message,
      });
    }
  }
  return results;
}

async function handleWebInbound(req, res) {
  try {
    const presented = extractSidecarApiKey(req);
    if (!presented) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    const config = await getChannelTransportConfig('whatsapp');
    if (!verifySidecarApiKey(presented, config)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    const result = await receiveInboundText({
      provider: 'web',
      from: req.body && req.body.from,
      body: req.body && req.body.body,
      id: req.body && req.body.id,
      audioBase64: req.body && req.body.audioBase64,
      mimeType: req.body && req.body.mimeType,
      latitude: req.body && req.body.latitude,
      longitude: req.body && req.body.longitude,
      locationName: req.body && req.body.locationName,
      locationAddress: req.body && req.body.locationAddress,
    });
    return res.json({ ok: true, ...result });
  } catch (err) {
    logger.error('notifications.whatsapp.inbound', 'Web inbound failed', { error: err.message });
    return res.status(500).json({ ok: false, error: 'Failed to store inbound message' });
  }
}

function handleMetaVerify(req, res) {
  const result = verifyMetaChallenge({
    mode: req.query['hub.mode'],
    token: req.query['hub.verify_token'],
    challenge: req.query['hub.challenge'],
  });
  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }
  return res.status(200).type('text/plain').send(result.challenge);
}

async function handleMetaWebhook(req, res) {
  const signature = req.get('x-hub-signature-256');
  if (!verifyMetaSignature(rawBodyOf(req), signature)) {
    logger.warn('notifications.whatsapp.inbound', 'Rejected Meta webhook with invalid signature');
    return res.status(403).json({ ok: false, error: 'Invalid signature' });
  }
  await persistMany('meta', extractMetaInboundMessages(parsedJsonBody(req)));
  return res.status(200).send('EVENT_RECEIVED');
}

async function handleTwilioWebhook(req, res) {
  try {
    const signature = req.get('x-twilio-signature');
    if (!signature) {
      logger.warn('notifications.whatsapp.inbound', 'Rejected Twilio webhook with missing signature');
      return res.status(403).type('text/plain').send('Invalid signature');
    }
    const config = await getChannelTransportConfig('whatsapp');
    const params = req.body && typeof req.body === 'object' ? req.body : {};
    const valid = verifyTwilioSignature({
      url: requestPublicUrl(req),
      params,
      signature,
      authToken: config && config.authToken,
    });
    if (!valid) {
      logger.warn('notifications.whatsapp.inbound', 'Rejected Twilio webhook with invalid signature');
      return res.status(403).type('text/plain').send('Invalid signature');
    }
    const inbound = extractTwilioInbound(params, config && config.from);
    if (inbound) {
      await persistMany('twilio', [inbound]);
    }
    return res.status(200).type('text/xml').send('<Response></Response>');
  } catch (err) {
    logger.error('notifications.whatsapp.inbound', 'Twilio inbound failed', { error: err.message });
    return res.status(500).type('text/plain').send('Webhook processing error');
  }
}

module.exports = {
  extractMetaInboundMessages,
  extractTwilioInbound,
  handleWebInbound,
  handleMetaVerify,
  handleMetaWebhook,
  handleTwilioWebhook,
};
