const mongoose = require('mongoose');

const ClassroomSessionSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: true
  },
  scheduledBy: {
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
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  date: {
    type: Date,
    required: [true, 'Please provide a date']
  },
  time: {
    type: String,
    required: [true, 'Please provide a time']
  },
  duration: {
    type: Number,
    required: [true, 'Please provide duration in minutes'],
    min: [1, 'Duration must be at least 1 minute']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
ClassroomSessionSchema.index({ classroomId: 1, date: 1 });
ClassroomSessionSchema.index({ scheduledBy: 1 });

module.exports = mongoose.model('ClassroomSession', ClassroomSessionSchema);
