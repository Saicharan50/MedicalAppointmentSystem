const express = require('express');

const router = express.Router();

router.use('/aiBooking', require('./aiBookingTest'));
router.use('/test-health', require('./test-health'));
router.use(require('./auth'));
router.use(require('./user'));
router.use(require('./doctors'));
router.use(require('./appointments'));
router.use(require('./assistant'));
router.use(require('./health'));
router.use('/doctor', require('./doctor'));
router.use(require('./debug'));
router.use(require('./simple-chat'));

module.exports = router;
