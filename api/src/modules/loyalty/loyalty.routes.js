'use strict';

const express = require('express');
const { sendCampaign } = require('./campaigns');

const router = express.Router();

router.post('/campaigns/:id/send', sendCampaign);

module.exports = router;
