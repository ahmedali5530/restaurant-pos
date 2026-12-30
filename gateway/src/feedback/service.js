'use strict';

class FeedbackError extends Error {
  constructor(message, status = 400, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const first = (result) => rows(result)[0];

async function ensureSchema(db) {
  await db.query(`
    DEFINE TABLE IF NOT EXISTS feedback_form TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
    DEFINE TABLE IF NOT EXISTS feedback_response TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
  `);
}

async function getPublicForm(db, token) {
  await ensureSchema(db);
  const clean = String(token || '').trim();
  if (!clean) throw new FeedbackError('This feedback link is not valid.', 404, 'INVALID_TOKEN');
  const form = first(await db.query(
    `SELECT * FROM feedback_form WHERE token = $formToken LIMIT 1`,
    { formToken: clean },
  ));
  if (!form || form.enabled === false) {
    throw new FeedbackError('This feedback form is not available.', 404, 'FORM_UNAVAILABLE');
  }
  return {
    name: form.name,
    thankYou: form.thank_you || 'Thank you for your feedback.',
    googleReviewUrl: form.google_review_url || null,
    askTable: Boolean(form.ask_table),
    fields: Array.isArray(form.fields) ? form.fields : [],
  };
}

function ratingFromAnswers(fields, answers) {
  for (const field of fields || []) {
    if (field?.type === 'stars' || field?.type === 'nps') {
      const value = Number(answers?.[field.id]);
      if (Number.isFinite(value)) return value;
    }
  }
  return null;
}

async function submitPublicForm(db, token, body = {}) {
  await ensureSchema(db);
  const clean = String(token || '').trim();
  const form = first(await db.query(
    `SELECT * FROM feedback_form WHERE token = $formToken LIMIT 1`,
    { formToken: clean },
  ));
  if (!form || form.enabled === false) {
    throw new FeedbackError('This feedback form is not available.', 404, 'FORM_UNAVAILABLE');
  }
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const fields = Array.isArray(form.fields) ? form.fields : [];
  for (const field of fields) {
    if (!field?.required) continue;
    const value = answers[field.id];
    const empty = value == null || value === '' || (Array.isArray(value) && value.length === 0);
    if (empty) throw new FeedbackError(`Please answer: ${field.label || 'required question'}`, 400, 'REQUIRED');
  }
  const created = first(await db.query(
    `CREATE feedback_response SET
      form = $form,
      answers = $answers,
      rating = $rating,
      table_number = $table,
      created_at = time::now()`,
    {
      form: form.id,
      answers,
      rating: ratingFromAnswers(fields, answers),
      table: body.tableNumber ? String(body.tableNumber).slice(0, 40) : null,
    },
  ));
  const rating = ratingFromAnswers(fields, answers);
  return {
    id: created?.id,
    thankYou: form.thank_you || 'Thank you for your feedback.',
    googleReviewUrl: rating != null && rating >= 4 ? (form.google_review_url || null) : null,
  };
}

module.exports = {
  FeedbackError,
  getPublicForm,
  submitPublicForm,
};
