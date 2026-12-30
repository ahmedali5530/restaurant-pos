'use strict';

const {
  getPublicChannelConfig,
  getChannelTransportConfig,
  saveChannelConfig,
  normalizeHost,
} = require('./channel.store');

async function getPublicSmtpConfig() {
  const config = await getPublicChannelConfig('email');
  return {
    host: config.host,
    port: config.port,
    secure: config.secure,
    username: config.username,
    from: config.from,
    configured: config.configured,
    hasPassword: config.hasPassword,
    provider: config.provider,
  };
}

async function getSmtpTransportConfig() {
  const config = await getChannelTransportConfig('email');
  return {
    host: config.host,
    port: config.port,
    secure: config.secure,
    username: config.username,
    from: config.from,
    configured: config.configured,
    hasPassword: config.hasPassword,
    password: config.password || '',
    provider: config.provider,
  };
}

async function saveSmtpConfig(input) {
  const saved = await saveChannelConfig('email', {
    provider: input.provider || 'smtp',
    ...input,
  });
  return {
    host: saved.host,
    port: saved.port,
    secure: saved.secure,
    username: saved.username,
    from: saved.from,
    configured: saved.configured,
    hasPassword: saved.hasPassword,
    provider: saved.provider,
  };
}

module.exports = {
  getPublicSmtpConfig,
  getSmtpTransportConfig,
  saveSmtpConfig,
  normalizeHost,
};
