'use strict';

const logger = require('../../lib/logger');
const {
  dueMilestones,
  renderMilestone,
  cancelledCopy,
} = require('./order.progress');
const {
  listTargets,
  listNotices,
  markNotice,
  loadOrderSnapshot,
  backfillWhatsappTargets,
} = require('./order.progress.store');
const { sendConversationMessage } = require('./channel.outbound');

const TICK_MS = 8_000;

let timer = null;
let ticking = false;

async function notifyTarget(target, deps = {}) {
  const loadSnapshot = deps.loadOrderSnapshot || loadOrderSnapshot;
  const loadNotices = deps.listNotices || listNotices;
  const saveNotice = deps.markNotice || markNotice;
  const send = deps.sendConversationMessage || sendConversationMessage;
  const orderId = target && (target.order && (target.order.id || target.order) || target.order);
  const channel = String(target && target.channel || '');
  const recipient = String(target && target.recipient || '').trim();
  if (!orderId || !channel || !recipient) return { sent: 0, skipped: 1 };

  const snapshot = await loadSnapshot(orderId, deps.db);
  if (!snapshot || !snapshot.order || snapshot.order.deleted_at) return { sent: 0, skipped: 1 };

  const notices = await loadNotices(orderId, channel, deps.db);
  const due = dueMilestones(snapshot.order, snapshot.kitchenRows, notices);
  let sentCount = 0;
  for (const milestone of due) {
    const body = milestone === 'cancelled'
      ? cancelledCopy(snapshot.order, notices)
      : renderMilestone(milestone, snapshot.order);
    if (!body) continue;
    try {
      const result = await send({
        channel,
        recipient,
        body,
        conversationKey: target.conversation_key,
        db: deps.db,
      });
      if (result && result.skipped) {
        await saveNotice({
          orderId,
          channel,
          milestone,
          recipient,
          body,
          status: 'skipped',
          error: result.reason || 'skipped',
        }, deps.db);
        continue;
      }
      await saveNotice({
        orderId,
        channel,
        milestone,
        recipient,
        body,
        status: 'sent',
      }, deps.db);
      notices.push({ milestone, status: 'sent' });
      sentCount += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await saveNotice({
        orderId,
        channel,
        milestone,
        recipient,
        body,
        status: 'failed',
        error: message,
      }, deps.db).catch(() => {});
      logger.warn('notifications.order_progress', `${channel} ${milestone} failed`, message);
    }
  }
  return { sent: sentCount, skipped: 0 };
}

async function tick(deps = {}) {
  if (ticking && !deps.force) return { skipped: true };
  ticking = true;
  try {
    const backfill = deps.backfillWhatsappTargets || backfillWhatsappTargets;
    const loadTargets = deps.listTargets || listTargets;
    await backfill(deps.db);
    const targets = await loadTargets({ hours: 48 }, deps.db);
    let sent = 0;
    for (const target of targets) {
      const result = await notifyTarget(target, deps);
      sent += result.sent;
      await new Promise((resolve) => setImmediate(resolve));
    }
    return { sent, targets: targets.length };
  } catch (error) {
    logger.error(
      'notifications.order_progress',
      'worker tick failed',
      error instanceof Error ? error.message : String(error),
    );
    return { sent: 0, error: true };
  } finally {
    ticking = false;
  }
}

function startOrderProgressWorker() {
  if (timer) return;
  logger.info('notifications.order_progress', `worker started (every ${TICK_MS / 1000}s)`);
  void tick();
  timer = setInterval(() => {
    void tick();
  }, TICK_MS);
  if (typeof timer.unref === 'function') timer.unref();
}

module.exports = {
  TICK_MS,
  notifyTarget,
  tick,
  startOrderProgressWorker,
};
