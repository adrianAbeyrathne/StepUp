const mongoose = require('mongoose')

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
    minlength: [3, 'Title must be at least 3 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'My Sessions',
      'Classroom Session',
      'Tutor Session',
      'Reminder'
    ]
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  startTime: { type: String },
  endTime: { type: String },
  duration: { type: Number },
  description: {
    type: String,
    maxlength: [300, 'Description cannot exceed 300 characters']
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
    enum: [
      'Does not repeat',
      'Daily',
      'Weekly',
      'Monthly'
    ],
    default: 'Does not repeat'
  },
  status: {
    type: String,
    default: 'upcoming',
    enum: ['upcoming', 'completed', 'cancelled']
  },
  isCompleted: { type: Boolean, default: false },
  completedAt: { type: Date },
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
    required: [true, 'Creator is required']
  }
}, { timestamps: true })

calendarEventSchema.index({ userId: 1 })
calendarEventSchema.index({ date: 1 })
calendarEventSchema.index({ category: 1 })
calendarEventSchema.index({ status: 1 })

module.exports = mongoose.model(
  'CalendarEvent',
  calendarEventSchema
)
