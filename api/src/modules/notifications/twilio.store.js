'use strict';

const { getPublicChannelConfig, saveChannelConfig } = require('./channel.store');

async function getPublicTwilioConfig() {
  const sms = await getPublicChannelConfig('sms');
  const whatsapp = await getPublicChannelConfig('whatsapp');
  return {
    accountSid: sms.accountSid || whatsapp.accountSid || '',
    smsFrom: sms.from || '',
    whatsappFrom: whatsapp.from || '',
    configuredSms: Boolean(sms.configured && sms.provider === 'twilio'),
    configuredWhatsapp: Boolean(whatsapp.configured && whatsapp.provider === 'twilio'),
    hasAuthToken: Boolean(sms.hasAuthToken || whatsapp.hasAuthToken),
  };
}

async function saveTwilioConfig(input) {
  if (input.smsFrom != null || input.accountSid || input.authToken) {
    await saveChannelConfig('sms', {
      provider: 'twilio',
      accountSid: input.accountSid,
      authToken: input.authToken,
      from: input.smsFrom,
    });
  }
  if (input.whatsappFrom != null || input.accountSid || input.authToken) {
    await saveChannelConfig('whatsapp', {
      provider: 'twilio',
      accountSid: input.accountSid,
      authToken: input.authToken,
      from: input.whatsappFrom,
    });
  }
  return getPublicTwilioConfig();
}

module.exports = {
  getPublicTwilioConfig,
  saveTwilioConfig,
};
