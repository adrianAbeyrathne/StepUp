const express = require('express');
const router = express.Router();
const { getMyCalendarEvents } = require('../controllers/calendarController');
const { protect } = require('../middleware/authMiddleware');

router.get('/events', protect, getMyCalendarEvents);

module.exports = router;