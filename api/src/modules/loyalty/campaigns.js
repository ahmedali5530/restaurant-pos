'use strict';

const { getClient } = require('../../lib/surreal-client');
const { sessionHasAnyModule } = require('../notifications/permissions');
const { sendSms, sendWhatsapp } = require('../notifications/channel.sender');
const { sendMail } = require('../notifications/mailer');
const { renderBody, destinationFor, inGroup, campaignChannels } = require('./campaign.helpers');

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const first = (result) => rows(result)[0];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendCampaign(req, res, next) {
  try {
    if (!(await sessionHasAnyModule(req, ['loyalty.campaigns', 'loyalty.campaigns.update']))) {
      return res.status(req.posSession ? 403 : 401).json({ ok: false, error: req.posSession ? 'Permission denied' : 'Unauthorized' });
    }
    const db = await getClient();
    const campaignId = String(req.params.id || '');
    const recordId = campaignId.includes(':') ? campaignId : `loyalty_campaign:${campaignId}`;
    const campaign = first(await db.query(`SELECT * FROM type::record($id) FETCH group`, { id: recordId }));
    if (!campaign) {
      return res.status(404).json({ ok: false, error: 'Campaign not found' });
    }
    const channels = campaignChannels(campaign);
    if (!channels.length) {
      return res.status(400).json({ ok: false, error: 'Select at least one channel' });
    }

    await db.query(`UPDATE $id SET status = 'sending'`, { id: campaign.id });
    const customers = rows(await db.query(`SELECT id, name, phone, email, points, groups, marketing_opt_in FROM customer`));
    const groupId = campaign.group?.id ?? campaign.group;
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const customer of customers) {
      if (!customer?.marketing_opt_in || !inGroup(customer, groupId)) {
        skipped += 1;
        continue;
      }
      const body = renderBody(campaign.body, customer);
      let attempted = 0;
      let anySent = false;
      for (const channel of channels) {
        const destination = destinationFor(channel, customer);
        if (!destination) continue;
        attempted += 1;
        let status = 'sent';
        let error = null;
        try {
          if (channel === 'sms') await sendSms({ to: destination, body });
          else if (channel === 'whatsapp') {
            await sendWhatsapp({
              to: destination,
              body,
              template: campaign.whatsapp_template || undefined,
              title: campaign.whatsapp_template || undefined,
            });
          }
          else if (channel === 'email') {
            const result = await sendMail({ to: destination, subject: campaign.subject || campaign.name, text: body });
            if (result.failed?.length) throw new Error(result.failed[0].error || 'Email failed');
          } else {
            throw new Error('Unsupported channel');
          }
          anySent = true;
        } catch (err) {
          status = 'failed';
          error = err.message || String(err);
        }
        await db.query(
          `CREATE loyalty_campaign_recipient SET
            campaign = $campaign,
            customer = $customer,
            destination = $destination,
            channel = $channel,
            status = $status,
            error = $error,
            sent_at = time::now()`,
          { campaign: campaign.id, customer: customer.id, destination, channel, status, error },
        );
        await sleep(200);
      }
      if (!attempted) skipped += 1;
      else if (anySent) sent += 1;
      else failed += 1;
    }

    await db.query(
      `UPDATE $id SET status = $status, sent_count = $sent, failed_count = $failed, sent_at = time::now()`,
      { id: campaign.id, status: failed && !sent ? 'failed' : 'sent', sent, failed },
    );
    return res.json({ ok: true, sent, failed, skipped });
  } catch (err) {
    next(err);
  }
}

module.exports = { sendCampaign, renderBody, destinationFor, inGroup, campaignChannels };
