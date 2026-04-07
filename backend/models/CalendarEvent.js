const mongoose = require('mongoose');

const CalendarEventSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  category: {
    type: String,
    required: [true, 'Please provide a category'],
    enum: {
      values: ['My Sessions', 'Classroom Session', 'Tutor Session', 'Reminder'],
      message: '{VALUE} is not a valid category'
    }
  },
  date: {
    type: Date,
    required: [true, 'Please provide a date']
  },
  startTime: {
    type: String
    // stored as "10:30 AM"
    // null for Reminder category
  },
  endTime: {
    type: String
    // stored as "12:00 PM"
    // null for Reminder category
  },
  duration: {
    type: Number
    // in minutes, auto-calculated
    // null for Reminder category
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reminder: {
    type: String,
    enum: ['None', '15 min', '30 min', '1 hour', '1 day'],
    default: 'None'
  },
  repeat: {
    type: String,
    enum: ['Does not repeat', 'Daily', 'Weekly', 'Monthly'],
    default: 'Does not repeat'
  },
  status: {
    type: String,
    enum: ['upcoming', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  relatedSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassroomSession'
  },
  relatedClassroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt on save
CalendarEventSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes
CalendarEventSchema.index({ userId: 1 });
CalendarEventSchema.index({ date: 1 });
CalendarEventSchema.index({ category: 1 });
CalendarEventSchema.index({ status: 1 });
CalendarEventSchema.index({ userId: 1, date: 1, category: 1 });
CalendarEventSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('CalendarEvent', CalendarEventSchema);
