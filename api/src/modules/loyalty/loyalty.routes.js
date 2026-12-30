'use strict';

const express = require('express');
const { sendCampaign } = require('./campaigns');
const { notifyReservation } = require('./reservations');

const router = express.Router();

router.post('/campaigns/:id/send', sendCampaign);
router.post('/reservations/:id/notify', notifyReservation);

module.exports = router;
