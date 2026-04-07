const mongoose = require('mongoose')

const classroomDiscussionSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: [true, 'Classroom ID is required']
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Poster is required']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    trim: true
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassroomDiscussion',
    default: null
  },
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true })

classroomDiscussionSchema.index({ classroomId: 1 })
classroomDiscussionSchema.index({ parentId: 1 })

module.exports = mongoose.model(
  'ClassroomDiscussion',
  classroomDiscussionSchema
)
