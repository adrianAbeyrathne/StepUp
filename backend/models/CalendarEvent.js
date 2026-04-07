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
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  // Keep category flexible for backward compatibility with legacy/local values.
  category: {
    type: String,
    required: [true, 'Category is required'],
    default: 'Classroom Sessions',
    trim: true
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
  duration: {
    type: Number,
    default: null
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reminder: {
    type: String,
    default: 'None'
  },
  reminderMinutes: {
    type: Number,
    default: 15
  },
  repeat: {
    type: String,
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
    type: Date,
    default: null
  },
  relatedClassroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom'
  },
  relatedSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassroomSession'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

calendarEventSchema.index({ userId: 1, date: 1 });
calendarEventSchema.index({ userId: 1, status: 1 });
calendarEventSchema.index({ relatedClassroomId: 1 });
calendarEventSchema.index({ relatedSessionId: 1 });

module.exports = mongoose.model('CalendarEvent', calendarEventSchema);