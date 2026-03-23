const mongoose = require('mongoose');

const ClassroomDiscussionSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: true
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Please provide content'],
    trim: true,
    maxlength: [2000, 'Discussion content cannot exceed 2000 characters']
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassroomDiscussion',
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
ClassroomDiscussionSchema.index({ classroomId: 1, createdAt: -1 });
ClassroomDiscussionSchema.index({ parentId: 1 });
ClassroomDiscussionSchema.index({ postedBy: 1 });

module.exports = mongoose.model('ClassroomDiscussion', ClassroomDiscussionSchema);
