const mongoose = require('mongoose');

const MaterialVersionSchema = new mongoose.Schema({
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: [true, 'Material ID is required']
  },
  versionNumber: {
    type: Number,
    required: [true, 'Version number is required'],
    min: 1
  },
  fileUrl: {
    type: String,
    required: [true, 'File URL is required']
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: String
  },
  changelog: {
    type: String,
    required: [true, 'Changelog is required'],
    trim: true,
    maxlength: [500, 'Changelog cannot exceed 500 characters']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index for faster queries
MaterialVersionSchema.index({ materialId: 1, versionNumber: -1 });

// Ensure unique version numbers per material
MaterialVersionSchema.index({ materialId: 1, versionNumber: 1 }, { unique: true });

module.exports = mongoose.model('MaterialVersion', MaterialVersionSchema);
