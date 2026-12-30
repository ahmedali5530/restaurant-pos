'use strict';

const { getClient } = require('../../lib/surreal-client');
const logger = require('../../lib/logger');
const { sendMail } = require('../notifications/mailer');
const { sendSms, sendWhatsapp, normalizePhone } = require('../notifications/channel.sender');
const { runKashifPrompt } = require('./kashif-runner');
const { loadAuthorModules } = require('./kashif-permissions');
const { loadEventSummary } = require('./events');
const {
  rowsOf,
  recordId,
  asArray,
  nowDate,
  todayRangeUtc,
} = require('./helpers');

const LARGE_DISCOUNT_RATE_THRESHOLD = 20;
const LARGE_DISCOUNT_AMOUNT_THRESHOLD = 50000;

function normalizeRecordToken(token, table) {
  const value = String(token ?? '').trim();
  if (!value) return '';
  return value.includes(':') ? value : `${table}:${value}`;
}

function userDisplayName(user) {
  const name = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
  return name || recordId(user.id);
}

function userMatchesRecipientToken(token, user) {
  const lookup = String(token ?? '').trim();
  if (!lookup) return false;
  const id = recordId(user.id);
  if (lookup === id || normalizeRecordToken(lookup, 'user') === id) return true;
  if (String(user.login ?? '').toLowerCase() === lookup.toLowerCase()) return true;
  return userDisplayName(user).toLowerCase() === lookup.toLowerCase();
}

function userMatchesRuleRecipients(user, recipientUsers, recipientRoles) {
  if (recipientUsers.some((token) => userMatchesRecipientToken(token, user))) {
    return true;
  }
  const roleId = recordId(user.role_id ?? user.user_role);
  const roleName = String(user.role_name ?? '').trim();
  return recipientRoles.some((token) => {
    const lookup = String(token ?? '').trim();
    if (!lookup) return false;
    if (roleId && (lookup === roleId || normalizeRecordToken(lookup, 'user_role') === roleId)) {
      return true;
    }
    return Boolean(roleName) && roleName.toLowerCase() === lookup.toLowerCase();
  });
}

async function loadRecipientUsers() {
  const db = await getClient();
  return rowsOf(await db.query(
    `SELECT id, login, email, phone, whatsapp, first_name, last_name, user_role, user_role.name AS role_name
     FROM user
     WHERE deleted_at = none
     FETCH user_role`,
  ));
}

async function resolveRecipients(rule) {
  const users = await loadRecipientUsers();
  const recipientUsers = asArray(rule.recipient_users);
  const recipientRoles = asArray(rule.recipient_roles);
  const unique = new Map();
  for (const user of users) {
    if (!userMatchesRuleRecipients(user, recipientUsers, recipientRoles)) continue;
    const id = recordId(user.id);
    unique.set(id, {
      id,
      record: user.id,
      email: user.email,
      phone: user.phone,
      whatsapp: user.whatsapp,
      name: userDisplayName(user),
    });
  }
  return [...unique.values()];
}

async function logDelivery(rule, recipientId, channel, status, error) {
  const db = await getClient();
  await db.query(
    `CREATE notification_delivery CONTENT {
      rule: $rule,
      recipient: $recipient,
      channel: $channel,
      status: $status,
      error: $error,
      created_at: $created_at
    }`,
    {
      rule: rule?.id || null,
      recipient: recipientId || null,
      channel,
      status,
      error: error ?? null,
      created_at: nowDate(),
    },
  );
}

function itemRevenue(item) {
  const price = Number(item?.price || 0);
  const quantity = Number(item?.quantity || 0);
  return price * quantity;
}

function itemName(item) {
  if (item?.menu) return String(item.menu);
  if (item?.item && typeof item.item === 'object' && item.item.name) return String(item.item.name);
  return 'Dish';
}

async function buildSalesSnapshotText() {
  const db = await getClient();
  const { start, end } = todayRangeUtc();
  const orders = rowsOf(await db.query(
    `SELECT id, status, discount_amount, payments, items
     FROM order
     WHERE status = 'Paid' AND created_at >= $start AND created_at < $end AND deleted_at = none
     FETCH payments, items, items.item`,
    { start, end },
  ));
  const voids = rowsOf(await db.query(
    `SELECT id, quantity, items
     FROM order_void
     WHERE created_at >= $start AND created_at < $end
     FETCH items`,
    { start, end },
  ));
  const discounts = rowsOf(await db.query(
    `SELECT id, applied_amount, removed_at
     FROM order_discount
     WHERE created_at >= $start AND created_at < $end AND removed_at = none`,
    { start, end },
  ));

  let collected = 0;
  let netSales = 0;
  let orderDiscounts = 0;
  const dishTotals = new Map();

  for (const order of orders) {
    orderDiscounts += Number(order.discount_amount || 0);
    for (const payment of order.payments || []) {
      collected += Number(payment?.amount || 0);
    }
    for (const item of order.items || []) {
      if (!item || item.deleted_at) continue;
      const revenue = itemRevenue(item);
      netSales += revenue;
      const name = itemName(item);
      const current = dishTotals.get(name) || { name, revenue: 0 };
      current.revenue += revenue;
      dishTotals.set(name, current);
    }
  }
  netSales = Math.max(0, netSales - orderDiscounts);

  let totalVoids = 0;
  for (const entry of voids) {
    const quantity = Number(entry.quantity || 1);
    const items = (entry.items || []).filter(Boolean);
    if (!items.length) {
      totalVoids += quantity;
      continue;
    }
    for (const item of items) {
      totalVoids += itemRevenue({ ...item, quantity });
    }
  }

  const appliedDiscounts = discounts.reduce((sum, row) => sum + Number(row.applied_amount || 0), 0);
  const top = [...dishTotals.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((dish) => `${dish.name}: ${dish.revenue}`)
    .join('\n');

  return [
    `Net sales: ${netSales}`,
    `Collected: ${collected}`,
    `Voids: ${totalVoids}`,
    `Discounts: ${appliedDiscounts || orderDiscounts}`,
    top ? `Top dishes:\n${top}` : '',
  ].filter(Boolean).join('\n');
}

async function runServerPrompt(rule, { event, includeWrite, eventFacts } = {}) {
  const trimmed = String(rule.prompt ?? '').trim();
  if (!trimmed) {
    throw new Error('prompt is required for run_prompt');
  }
  const allowedModules = await loadAuthorModules(rule.created_by);
  const result = await runKashifPrompt(trimmed, {
    allowedModules,
    createdBy: rule.created_by,
    includeWrite: Boolean(includeWrite),
    eventFacts: eventFacts || '',
  });
  if (result.type === 'write_proposal') {
    if (!includeWrite) {
      throw new Error('Custom automation prompts are read-only and cannot propose changes');
    }
    return result;
  }
  return result;
}

function isLargeDiscount(event) {
  return (event.applied_rate != null && Number(event.applied_rate) >= LARGE_DISCOUNT_RATE_THRESHOLD)
    || (event.applied_amount != null && Number(event.applied_amount) >= LARGE_DISCOUNT_AMOUNT_THRESHOLD);
}

async function deliverRule(rule, { event, live } = {}) {
  const recipients = await resolveRecipients(rule);
  if (!recipients.length) {
    await logDelivery(rule, null, 'in_app', 'failed', 'No matching recipients');
    throw new Error('No matching recipients');
  }

  let title = rule.name;
  let body = String(rule.message ?? '').trim();
  let payload = null;
  const snapshotText = rule.action === 'send_sales_snapshot'
    ? await buildSalesSnapshotText()
    : '';
  const eventSummary = event?.id ? await loadEventSummary(event) : null;
  const eventText = eventSummary?.text || '';
  const eventFacts = eventSummary
    ? [eventSummary.text, eventSummary.json].filter(Boolean).join('\n\n')
    : '';

  if (live) {
    title = live.title || rule.name;
    body = [String(rule.message ?? '').trim(), String(live.body ?? '').trim()].filter(Boolean).join('\n\n');
    if (live.proposal?.toolName && live.proposal?.args) {
      payload = {
        kind: 'write_proposal',
        status: 'pending',
        toolName: live.proposal.toolName,
        args: live.proposal.args,
      };
    }
  } else if (rule.action === 'send_sales_snapshot') {
    title = `${rule.name}: sales snapshot`;
    body = [snapshotText, eventText].filter(Boolean).join('\n\n');
  } else if (rule.action === 'run_prompt' || rule.action === 'propose_write') {
    title = `${rule.name}: custom prompt`;
    const result = await runServerPrompt(rule, {
      event,
      includeWrite: rule.action === 'propose_write',
      eventFacts,
    });
    if (result.type === 'write_proposal') {
      body = result.answer;
      payload = {
        kind: 'write_proposal',
        status: 'pending',
        toolName: result.proposal.toolName,
        args: result.proposal.args,
      };
    } else {
      body = result.answer;
    }
  } else if (rule.action === 'send_message') {
    title = rule.name;
    body = [String(rule.message ?? '').trim(), eventText].filter(Boolean).join('\n');
  } else {
    throw new Error(`Unsupported action: ${rule.action}`);
  }

  if (!String(body).trim()) {
    throw new Error('Delivery body is empty');
  }

  const channels = asArray(rule.channels);
  if (payload && !channels.includes('in_app')) {
    channels.push('in_app');
  }
  let delivered = 0;
  let skipped = 0;
  const emails = [];

  for (const recipient of recipients) {
    if (channels.includes('in_app')) {
      const db = await getClient();
      await db.query(
        `CREATE user_notification CONTENT {
          recipient: $recipient,
          title: $title,
          body: $body,
          severity: 'info',
          source: 'rule',
          rule: $rule,
          payload: $payload,
          created_at: $created_at
        }`,
        {
          recipient: recipient.record,
          title,
          body,
          rule: rule.id,
          payload,
          created_at: nowDate(),
        },
      );
      await logDelivery(rule, recipient.record, 'in_app', 'sent');
      delivered += 1;
    }

    if (channels.includes('email')) {
      const email = String(recipient.email ?? '').trim();
      if (!email) {
        await logDelivery(rule, recipient.record, 'email', 'skipped', 'missing email');
        skipped += 1;
      } else {
        emails.push({ email, recipient });
      }
    }
  }

  const sendTextChannel = async (channel, addressOf) => {
    if (!channels.includes(channel)) return;
    for (const recipient of recipients) {
      const address = normalizePhone(addressOf(recipient));
      if (!address) {
        await logDelivery(rule, recipient.record, channel, 'skipped', `missing ${channel} number`);
        skipped += 1;
        continue;
      }
      try {
        if (channel === 'whatsapp') {
          await sendWhatsapp({ to: address, body, title });
        } else {
          await sendSms({ to: address, body });
        }
        await logDelivery(rule, recipient.record, channel, 'sent');
        delivered += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await logDelivery(rule, recipient.record, channel, 'failed', message);
        skipped += 1;
        logger.warn('automation', `${channel} delivery failed for ${rule.name}`, message);
      }
    }
  };

  await sendTextChannel('sms', (recipient) => recipient.phone);
  await sendTextChannel('whatsapp', (recipient) => recipient.whatsapp || recipient.phone);

  if (channels.includes('email') && emails.length) {
    try {
      const result = await sendMail({
        to: emails.map((row) => row.email),
        subject: title,
        text: body,
      });
      for (const address of result.sent) {
        const match = emails.find((row) => row.email === address);
        await logDelivery(rule, match?.recipient.record ?? null, 'email', 'sent');
        delivered += 1;
      }
      for (const fail of result.failed) {
        const match = emails.find((row) => row.email === fail.to);
        await logDelivery(rule, match?.recipient.record ?? null, 'email', 'failed', fail.error);
        skipped += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      for (const row of emails) {
        await logDelivery(rule, row.recipient.record, 'email', 'failed', message);
        skipped += 1;
      }
      logger.warn('automation', `email delivery failed for ${rule.name}`, message);
    }
  }

  return { delivered, skipped };
}

module.exports = {
  deliverRule,
  buildSalesSnapshotText,
  isLargeDiscount,
  LARGE_DISCOUNT_RATE_THRESHOLD,
  LARGE_DISCOUNT_AMOUNT_THRESHOLD,
};
