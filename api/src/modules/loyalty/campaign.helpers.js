'use strict';

function renderBody(template, customer) {
  return String(template || '')
    .replaceAll('{{name}}', String(customer.name || ''))
    .replaceAll('{{points}}', String(Math.floor(Number(customer.points) || 0)));
}

function destinationFor(channel, customer) {
  if (channel === 'email') return String(customer.email || '').trim();
  return String(customer.phone || '').trim();
}

function inGroup(customer, groupId) {
  if (!groupId) return true;
  const groups = Array.isArray(customer.groups) ? customer.groups : [];
  return groups.some((row) => String(row?.id ?? row) === String(groupId));
}

function campaignSkipReason(customer, channel, groupId) {
  if (!customer?.marketing_opt_in) return 'opt_in';
  if (!inGroup(customer, groupId)) return 'group';
  if (!destinationFor(channel, customer)) return 'destination';
  return null;
}

const CAMPAIGN_CHANNELS = ['sms', 'email', 'whatsapp'];

function campaignChannels(campaign) {
  const fromList = Array.isArray(campaign?.channels)
    ? campaign.channels.filter((value) => CAMPAIGN_CHANNELS.includes(value))
    : [];
  if (fromList.length) return [...new Set(fromList)];
  if (CAMPAIGN_CHANNELS.includes(campaign?.channel)) return [campaign.channel];
  return [];
}

module.exports = { renderBody, destinationFor, inGroup, campaignSkipReason, campaignChannels };
