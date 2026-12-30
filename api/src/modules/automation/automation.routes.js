'use strict';

const express = require('express');
const { runRule } = require('./automation.controller');

const router = express.Router();

router.post('/rules/:id/run', runRule);

module.exports = router;
