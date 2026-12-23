'use strict';

const nodemailer = require('nodemailer');
const { getSmtpTransportConfig } = require('./smtp.store');
const { markdownToEmailHtml } = require('./markdown-email');

function transportOptions(config) {
  const port = Number(config.port) || 587;
  const wantsTls = Boolean(config.secure);
  // Port 465 is SMTPS: TLS starts immediately. Port 587 and most relays
  // greet in plaintext, then upgrade with STARTTLS. Passing secure:true on
  // 587 makes OpenSSL read the SMTP banner as a TLS record ("wrong version number").
  const implicitTls = port === 465;
  return {
    host: config.host,
    port,
    secure: implicitTls,
    requireTLS: wantsTls && !implicitTls,
    auth: config.username ? { user: config.username, pass: config.password } : undefined,
  };
}

function friendlySmtpError(err) {
  const message = err?.message || String(err);
  if (/wrong version number/i.test(message)) {
    return 'SMTP TLS mismatch: port 465 uses SSL from the start; port 587 uses STARTTLS. Keep TLS on for Brevo/Gmail port 587.';
  }
  return message;
}

async function createTransport() {
  const config = await getSmtpTransportConfig();
  if (!config.configured) {
    const err = new Error('SMTP is not configured');
    err.status = 400;
    throw err;
  }
  return {
    config,
    transport: nodemailer.createTransport(transportOptions(config)),
  };
}

async function sendMail({ to, subject, text, html }) {
  const { config, transport } = await createTransport();
  const recipients = (Array.isArray(to) ? to : [to])
    .map((value) => String(value || '').trim())
    .filter(Boolean);
  const plain = String(text || '');
  const htmlBody = html == null ? await markdownToEmailHtml(plain) : String(html || '');
  const sent = [];
  const failed = [];
  for (const address of recipients) {
    try {
      await transport.sendMail({
        from: config.from,
        to: address,
        subject: String(subject || '').slice(0, 200),
        text: plain,
        html: htmlBody,
      });
      sent.push(address);
    } catch (err) {
      failed.push({ to: address, error: friendlySmtpError(err) });
    }
  }
  return { sent, failed };
}

module.exports = { sendMail, transportOptions, friendlySmtpError };
