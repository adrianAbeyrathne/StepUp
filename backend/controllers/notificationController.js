const Notification = require('../models/Notification');

/**
 * Helper function to create a notification
 * Can be called from any controller
 */
exports.createNotification = async (userId, title, message, type, metadata = {}, link = '') => {
  try {
    const safeTitle = String(title || '').trim() || 'Notification';
    const notification = await Notification.create({
      userId,
      title: safeTitle,
      message,
      type,
      metadata,
      link,
      isRead: false
    });
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    // Don't throw error - notification failure shouldn't break main operations
    return null;
  }
};

/**
 * Helper function to notify multiple users
 */
exports.createBulkNotifications = async (userIds, title, message, type, metadata = {}, link = '') => {
  try {
    const safeTitle = String(title || '').trim() || 'Notification';
    const notifications = userIds.map(userId => ({
      userId,
      title: safeTitle,
      message,
      type,
      metadata,
      link,
      isRead: false
    }));

    await Notification.insertMany(notifications);
  } catch (error) {
    console.error('Error creating bulk notifications:', error);
  }
};

/**
 * @desc    Get all notifications for logged-in user
 * @route   GET /api/notifications
 * @access  Private
 */
exports.getNotifications = async (req, res, next) => {
  try {
    const { unread, page = 1, limit = 50 } = req.query;

    // Build query
    const query = { userId: req.user._id };

    // Filter by unread if specified
    if (unread === 'true') {
      query.isRead = false;
    }

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const skip = (pageNum - 1) * limitNum;

    // Get notifications
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false
    });

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a single notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Check ownership
    if (notification.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this notification'
      });
    }

    // Mark as read
    notification.isRead = true;
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all notifications as read
 * @route   PUT /api/notifications/read-all
 * @access  Private
 */
exports.markAllAsRead = async (req, res, next) => {
  try {
    // Update all unread notifications for this user
    const result = await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} notifications marked as read`,
      data: {
        updatedCount: result.modifiedCount
      }
    });
  } catch (error) {
    next(error);
  }
};
