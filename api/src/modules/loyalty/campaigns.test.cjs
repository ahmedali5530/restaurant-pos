'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { campaignSkipReason, campaignChannels, destinationFor, inGroup, renderBody } = require('./campaign.helpers');

describe('loyalty campaigns', () => {
  it('skips customers without a destination', () => {
    assert.equal(destinationFor('sms', { phone: '' }), '');
    assert.equal(destinationFor('email', { email: 'a@b.c' }), 'a@b.c');
  });

  it('requires group membership when a group is set', () => {
    assert.equal(inGroup({ groups: ['customer_group:vip'] }, 'customer_group:vip'), true);
    assert.equal(inGroup({ groups: ['customer_group:vip'] }, 'customer_group:staff'), false);
  });

  it('renders placeholders', () => {
    assert.equal(renderBody('Hi {{name}} {{points}}', { name: 'Ada', points: 9 }), 'Hi Ada 9');
  });

  it('skips customers who did not opt in to marketing', () => {
    assert.equal(campaignSkipReason({ marketing_opt_in: false, phone: '123' }, 'sms', null), 'opt_in');
    assert.equal(campaignSkipReason({ marketing_opt_in: true, phone: '123' }, 'sms', null), null);
  });

  it('reads multiple channels and falls back to the legacy channel', () => {
    assert.deepEqual(campaignChannels({ channel: 'sms', channels: ['email', 'whatsapp'] }), ['email', 'whatsapp']);
    assert.deepEqual(campaignChannels({ channel: 'sms' }), ['sms']);
  });
});
