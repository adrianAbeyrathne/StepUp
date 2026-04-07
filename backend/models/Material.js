const mongoose = require('mongoose')

const materialSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [5, 'Title must be at least 5 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  module: {
    type: String,
    required: [true, 'Module is required'],
    trim: true
  },
  year: {
    type: String,
    required: [true, 'Year is required'],
    enum: ['Year 1', 'Year 2', 'Year 3']
  },
  topic: {
    type: String,
    required: [true, 'Topic is required'],
    trim: true,
    minlength: [3, 'Topic must be at least 3 characters']
  },
  contentType: {
    type: String,
    required: [true, 'Content type is required'],
    enum: ['Notes', 'Past Papers', 'Recordings', 'Summaries']
  },
  fileUrl: {
    type: String,
    required: [true, 'File URL is required']
  },
  fileName: {
    type: String,
    required: [true, 'File name is required']
  },
  fileSize: { type: String },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  },
  uploaderRole: {
    type: String,
    enum: ['student', 'tutor', 'representative', 'admin']
  },
  status: {
    type: String,
    default: 'Pending Verification',
    enum: [
      'Pending Verification',
      'Verified',
      'Rejected',
      'Under Review',
      'Flagged'
    ]
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: { type: Date },
  rejectionReason: { type: String },
  downloadCount: { type: Number, default: 0, min: 0 },
  currentVersion: { type: Number, default: 1 },
  isHidden: { type: Boolean, default: false }
}, { timestamps: true })

// Indexes for faster queries
materialSchema.index({ uploadedBy: 1 })
materialSchema.index({ status: 1 })
materialSchema.index({ module: 1 })
materialSchema.index({ isHidden: 1 })
materialSchema.index({ createdAt: -1 })
materialSchema.index({ downloadCount: -1 })

module.exports = mongoose.model('Material', materialSchema)