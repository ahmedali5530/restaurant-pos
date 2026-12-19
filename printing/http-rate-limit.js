'use strict';

const { rateLimit } = require('express-rate-limit');

function createHttpRateLimit(options = {}) {
  const windowMs = Number(process.env.HTTP_RATE_LIMIT_WINDOW_MS || options.windowMs || 60_000);
  const limit = Number(process.env.HTTP_RATE_LIMIT_MAX || options.limit || 600);
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === '/health' || req.path === '/health/',
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: 'Too many requests',
        code: 'rate_limited',
      });
    },
  });
}

module.exports = { createHttpRateLimit };
