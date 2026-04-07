const CalendarEvent = require('../models/CalendarEvent');

/**
 * @desc    Get calendar events for logged-in user
 * @route   GET /api/calendar/events
 * @access  Private
 */
exports.getMyCalendarEvents = async (req, res, next) => {
  try {
    const { from, to, limit = 200 } = req.query;
    const query = { userId: req.user._id };

    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to) query.date.$lte = new Date(to);
    }

    const size = Math.min(parseInt(limit, 10) || 200, 500);

    const events = await CalendarEvent.find(query)
      .sort({ date: 1, createdAt: -1 })
      .limit(size);

    res.json({
      success: true,
      data: events
    });
  } catch (error) {
    next(error);
  }
};