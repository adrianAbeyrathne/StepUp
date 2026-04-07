const mongoose = require('mongoose');

const ClassroomMaterialSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: true
  },
  uploadedBy: {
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
  fileUrl: {
    type: String
  },
  fileName: {
    type: String
  },
  fileSize: {
    type: String
  },
  link: {
    type: String
  },
  downloadCount: {
    type: Number,
    default: 0
  },
  type: {
    type: String,
    required: [true, 'Please provide a type'],
    enum: {
      values: ['File', 'Note', 'Link'],
      message: '{VALUE} is not a valid type'
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
ClassroomMaterialSchema.index({ classroomId: 1, createdAt: -1 });
ClassroomMaterialSchema.index({ uploadedBy: 1 });

module.exports = mongoose.model('ClassroomMaterial', ClassroomMaterialSchema);
