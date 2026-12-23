'use strict';

const { getPublicSmtpConfig, saveSmtpConfig } = require('./smtp.store');
const { sendMail } = require('./mailer');
const { getPublicTwilioConfig, saveTwilioConfig } = require('./twilio.store');
const { getPublicChannelConfig, saveChannelConfig } = require('./channel.store');
const { sendSms, sendWhatsapp, whatsappGatewayRequest } = require('./channel.sender');
const { getChannelTransportConfig } = require('./channel.store');
const { requireModule, sessionHasAnyModule } = require('./permissions');

function denyUnless(okModules) {
  return async (req, res) => {
    if (!(await sessionHasAnyModule(req, okModules))) {
      res.status(req.posSession ? 403 : 401).json({ ok: false, error: req.posSession ? 'Permission denied' : 'Unauthorized' });
      return false;
    }
    return true;
  };
}

const canReadConfig = denyUnless(['integrations.configuration', 'admin.automation_rules']);

async function getChannel(channel, req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicChannelConfig(channel));
  } catch (err) {
    next(err);
  }
}

async function putChannel(channel, req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    res.json(await saveChannelConfig(channel, req.body || {}));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function testChannel(channel, req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const to = String(req.body?.to || '').trim();
    if (!to) {
      return res.status(400).json({ ok: false, error: 'to is required' });
    }
    if (channel === 'email') {
      const result = await sendMail({
        to: [to],
        subject: 'POSR SMTP test',
        text: 'This is a test message from POSR notification email.',
      });
      if (result.failed.length) {
        return res.status(502).json({ ok: false, error: result.failed[0].error, ...result });
      }
      return res.json({ ok: true, ...result });
    }
    const send = channel === 'whatsapp' ? sendWhatsapp : sendSms;
    const result = await send({
      to,
      body: channel === 'whatsapp'
        ? 'This is a test WhatsApp message from POSR.'
        : 'This is a test SMS from POSR.',
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function getSmtp(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicSmtpConfig());
  } catch (err) {
    next(err);
  }
}

async function putSmtp(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const body = req.body || {};
    if (!String(body.host || '').trim() || !String(body.from || '').trim()) {
      return res.status(400).json({ ok: false, error: 'host and from are required' });
    }
    res.json(await saveSmtpConfig(body));
  } catch (err) {
    next(err);
  }
}

async function testSmtp(req, res, next) {
  return testChannel('email', req, res, next);
}

async function getTwilio(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicTwilioConfig());
  } catch (err) {
    next(err);
  }
}

async function putTwilio(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const body = req.body || {};
    if (!String(body.accountSid || '').trim()) {
      return res.status(400).json({ ok: false, error: 'accountSid is required' });
    }
    res.json(await saveTwilioConfig(body));
  } catch (err) {
    next(err);
  }
}

async function testTwilio(req, res, next) {
  const channel = String(req.body?.channel || 'sms').trim() === 'whatsapp' ? 'whatsapp' : 'sms';
  req.body = { ...(req.body || {}), channel };
  return testChannel(channel, req, res, next);
}

async function requireWebGateway() {
  const config = await getChannelTransportConfig('whatsapp');
  if (config.provider !== 'web') {
    const err = new Error('WhatsApp Web gateway is not the active provider');
    err.statusCode = 400;
    throw err;
  }
  if (!config.configured) {
    const err = new Error('WhatsApp is not configured');
    err.statusCode = 400;
    throw err;
  }
  return config;
}

async function getWhatsappSession(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session'));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function getWhatsappQr(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/qr'));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function startWhatsappSession(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/start', { method: 'POST', body: {} }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function logoutWhatsappSession(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/logout', { method: 'POST', body: {} }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function sendEmail(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'admin.automation_rules.run'))) return;
    const to = Array.isArray(req.body?.to) ? req.body.to : [];
    const subject = String(req.body?.subject || '').trim();
    const text = String(req.body?.text || '');
    if (!to.length || !subject) {
      return res.status(400).json({ ok: false, error: 'to and subject are required' });
    }
    const result = await sendMail({ to, subject, text });
    res.json({ ok: result.failed.length === 0, ...result });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSmtp,
  putSmtp,
  testSmtp,
  sendEmail,
  getTwilio,
  putTwilio,
  testTwilio,
  getEmail: (req, res, next) => getChannel('email', req, res, next),
  putEmail: (req, res, next) => putChannel('email', req, res, next),
  testEmail: (req, res, next) => testChannel('email', req, res, next),
  getSms: (req, res, next) => getChannel('sms', req, res, next),
  putSms: (req, res, next) => putChannel('sms', req, res, next),
  testSms: (req, res, next) => testChannel('sms', req, res, next),
  getWhatsapp: (req, res, next) => getChannel('whatsapp', req, res, next),
  putWhatsapp: (req, res, next) => putChannel('whatsapp', req, res, next),
  testWhatsapp: (req, res, next) => testChannel('whatsapp', req, res, next),
  getWhatsappSession,
  getWhatsappQr,
  startWhatsappSession,
  logoutWhatsappSession,
};
