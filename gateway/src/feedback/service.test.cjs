'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getPublicForm, submitPublicForm } = require('./service');

function fakeDb(handlers) {
  return {
    query: async (sql, params) => {
      if (sql.includes('DEFINE TABLE')) return [[]];
      if (sql.includes('FROM feedback_form')) {
        if (params && Object.prototype.hasOwnProperty.call(params, 'token')) {
          throw new Error('token is a protected bind name');
        }
        return [handlers.form ? [handlers.form] : []];
      }
      if (sql.includes('CREATE feedback_response')) {
        handlers.created = params;
        return [[{ id: 'feedback_response:1' }]];
      }
      return [[]];
    },
  };
}

describe('feedback public API', () => {
  it('rejects an unknown token', async () => {
    await assert.rejects(
      () => getPublicForm(fakeDb({ form: null }), 'missing'),
      (err) => err.status === 404,
    );
  });

  it('rejects a disabled form token', async () => {
    await assert.rejects(
      () => getPublicForm(fakeDb({ form: { id: 'feedback_form:1', enabled: false, fields: [] } }), 'tok'),
      (err) => err.status === 404,
    );
  });

  it('stores a valid response', async () => {
    const db = fakeDb({
      form: {
        id: 'feedback_form:1',
        enabled: true,
        thank_you: 'Thanks',
        google_review_url: 'https://example.com/review',
        fields: [{ id: 'stars', type: 'stars', label: 'Rate us', required: true }],
      },
    });
    const result = await submitPublicForm(db, 'tok', { answers: { stars: 5 }, tableNumber: '4' });
    assert.equal(result.thankYou, 'Thanks');
    assert.equal(result.googleReviewUrl, 'https://example.com/review');
  });
});
