'use strict';

const { rateLimit } = require('express-rate-limit');

/**
 * Process-wide HTTP rate limit. Uses express-rate-limit so scanners and
 * operators share one recognized control. Login still has its own stricter
 * failure lockout in rate-limiter.js.
 */
function createHttpRateLimit(options = {}) {
  const windowMs = Number(process.env.HTTP_RATE_LIMIT_WINDOW_MS || options.windowMs || 60_000);
  const limit = Number(process.env.HTTP_RATE_LIMIT_MAX || options.limit || 1200);
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === '/health' || req.path === '/health/',
    handler: (_req, res) => {
      res.status(429).json({
        ok: false,
        error: 'Too many requests',
        code: 'rate_limited',
      });
    },
  });
}

module.exports = { createHttpRateLimit };
