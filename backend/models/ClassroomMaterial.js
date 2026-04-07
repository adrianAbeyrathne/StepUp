const mongoose = require('mongoose')

const classroomMaterialSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: [true, 'Classroom ID is required']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'], // keep feature branch message
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'] // keep feature branch limit
  },
  type: {
    type: String,
    required: [true, 'Type is required'],
    enum: ['File', 'Note', 'Link']
  },
  fileUrl: { type: String },
  fileName: { type: String },
  fileSize: { type: String },
  link: { type: String },
  downloadCount: { type: Number, default: 0 }
}, { timestamps: true })

classroomMaterialSchema.index({ classroomId: 1 })

module.exports = mongoose.model('ClassroomMaterial', classroomMaterialSchema)