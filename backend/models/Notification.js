const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a title']
  },
  message: {
    type: String,
    required: [true, 'Please provide a message'],
    trim: true
  },
  type: {
    type: String,
    required: [true, 'Please provide a notification type'],
    enum: {
      values: [
        'material',
        'verified',
        'rejected',
        'new_version',
        'classroom',
        'session',
        'join_request',
        'join_approved',
        'join_rejected',
        'event_invite',
        'report',
        'system'
      ],
      message: '{VALUE} is not a valid notification type'
    }
  },
  link: {
    type: String
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId
  },
  relatedType: {
    type: String,
    enum: ['material', 'classroom', 'session', 'report']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
NotificationSchema.index({ userId: 1 });
NotificationSchema.index({ isRead: 1 });
NotificationSchema.index({ type: 1 });
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
