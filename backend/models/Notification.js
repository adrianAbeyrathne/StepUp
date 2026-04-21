const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true
  },
  message: {
    type: String,
    required: [true, 'Message is required']
  },
  type: {
    type: String,
    required: [true, 'Type is required'],
    enum: [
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
      'moderation',
      'payment',
      'system'
    ]
  },
  metadata: { type: mongoose.Schema.Types.Mixed },
  link: { type: String },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
  relatedId: { type: mongoose.Schema.Types.ObjectId },
  relatedType: {
    type: String,
    enum: ['material', 'classroom', 'session', 'report']
  }
}, { timestamps: true })

// Indexes for faster queries
notificationSchema.index({ userId: 1 })
notificationSchema.index({ isRead: 1 })
notificationSchema.index({ type: 1 })
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)