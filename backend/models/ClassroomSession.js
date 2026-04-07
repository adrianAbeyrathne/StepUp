const mongoose = require('mongoose')

const classroomSessionSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: [true, 'Classroom ID is required']
  },
  scheduledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Scheduler is required']
  },
  title: {
    type: String,
    required: [true, 'Session title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters']
  },
  description: { type: String },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required']
  },
  endTime: {
    type: String,
    required: [true, 'End time is required']
  },
  duration: {
    type: Number,
    required: [true, 'Duration is required']
  },
  meetingLink: { type: String },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  status: {
    type: String,
    default: 'upcoming',
    enum: ['upcoming', 'completed', 'cancelled']
  },
  isCompleted: { type: Boolean, default: false }
}, { timestamps: true })

classroomSessionSchema.index({ classroomId: 1 })
classroomSessionSchema.index({ date: 1 })
classroomSessionSchema.index({ scheduledBy: 1 })

module.exports = mongoose.model(
  'ClassroomSession',
  classroomSessionSchema
)
