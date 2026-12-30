'use strict';

const express = require('express');
const {
  getSmtp, putSmtp, testSmtp, sendEmail, getTwilio, putTwilio, testTwilio,
  getEmail, putEmail, testEmail, getSms, putSms, testSms, getWhatsapp, putWhatsapp, testWhatsapp,
  getWhatsappSession, getWhatsappQr, startWhatsappSession, logoutWhatsappSession,
  listWhatsappConversations, getWhatsappConversation, listWhatsappMessages,
  markWhatsappConversationRead, takeWhatsappConversation, blockWhatsappConversation,
  attachWhatsappConversationCustomer, replyWhatsappConversation,
} = require('./notifications.controller');

const router = express.Router();

router.get('/email', getEmail);
router.put('/email', putEmail);
router.post('/email/test', testEmail);
router.get('/sms', getSms);
router.put('/sms', putSms);
router.post('/sms/test', testSms);
router.get('/whatsapp', getWhatsapp);
router.put('/whatsapp', putWhatsapp);
router.post('/whatsapp/test', testWhatsapp);
router.get('/whatsapp/session', getWhatsappSession);
router.get('/whatsapp/session/qr', getWhatsappQr);
router.post('/whatsapp/session/start', startWhatsappSession);
router.post('/whatsapp/session/logout', logoutWhatsappSession);
router.get('/whatsapp/conversations', listWhatsappConversations);
router.get('/whatsapp/conversations/:id', getWhatsappConversation);
router.get('/whatsapp/conversations/:id/messages', listWhatsappMessages);
router.post('/whatsapp/conversations/:id/read', markWhatsappConversationRead);
router.post('/whatsapp/conversations/:id/take', takeWhatsappConversation);
router.post('/whatsapp/conversations/:id/block', blockWhatsappConversation);
router.post('/whatsapp/conversations/:id/customer', attachWhatsappConversationCustomer);
router.post('/whatsapp/conversations/:id/reply', replyWhatsappConversation);

router.get('/smtp', getSmtp);
router.put('/smtp', putSmtp);
router.post('/smtp/test', testSmtp);
router.post('/email', sendEmail);
router.get('/twilio', getTwilio);
router.put('/twilio', putTwilio);
router.post('/twilio/test', testTwilio);

module.exports = router;
