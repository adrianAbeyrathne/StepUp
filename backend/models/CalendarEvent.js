const mongoose = require('mongoose');

const calendarEventSchema = new mongoose.Schema({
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
  category: {
    type: String,
    required: [true, 'Category is required'],
    default: 'Classroom Sessions'
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  startTime: {
    type: String,
    default: null
  },
  endTime: {
    type: String,
    default: null
  },
  description: {
    type: String,
    default: ''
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
  reminderMinutes: {
    type: Number,
    default: 15
  },
  relatedClassroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom'
  },
  relatedSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassroomSession'
  }
}, { timestamps: true });

calendarEventSchema.index({ userId: 1, date: 1 });
calendarEventSchema.index({ relatedClassroomId: 1 });
calendarEventSchema.index({ relatedSessionId: 1 });

module.exports = mongoose.model('CalendarEvent', calendarEventSchema);