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
    required: [true, 'Please provide start time']
  },
  endTime: {
    type: String,
    required: [true, 'Please provide end time']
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
    enum: ['upcoming', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  isCompleted: { type: Boolean, default: false }
}, { timestamps: true })

// Indexes
classroomSessionSchema.index({ classroomId: 1 })
classroomSessionSchema.index({ date: 1 })
classroomSessionSchema.index({ scheduledBy: 1 })

module.exports = mongoose.model('ClassroomSession', classroomSessionSchema)