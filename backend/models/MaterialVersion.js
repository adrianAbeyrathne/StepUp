const mongoose = require('mongoose')

const materialVersionSchema = new mongoose.Schema({
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: [true, 'Material ID is required']
  },
  versionNumber: {
    type: Number,
    required: [true, 'Version number is required']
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
  changelog: {
    type: String,
    required: [true, 'Changelog is required'],
    trim: true,
    minlength: [10, 'Changelog must be at least 10 characters'],
    maxlength: [500, 'Changelog cannot exceed 500 characters']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  }
}, { timestamps: true })

// Index for faster queries
materialVersionSchema.index({ materialId: 1 })

module.exports = mongoose.model('MaterialVersion', materialVersionSchema)