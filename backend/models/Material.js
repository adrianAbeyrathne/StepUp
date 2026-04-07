const mongoose = require('mongoose');

const MaterialSchema = new mongoose.Schema({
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
  module: {
    type: String,
    required: [true, 'Please provide a module'],
    trim: true
  },
  year: {
    type: Number,
    required: [true, 'Please provide a year']
  },
  topic: {
    type: String,
    trim: true
  },
  contentType: {
    type: String,
    required: [true, 'Please provide a content type'],
    enum: {
      values: ['Notes', 'Past Papers', 'Recordings', 'Summaries'],
      message: '{VALUE} is not a valid content type'
    }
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
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploaderRole: {
    type: String,
    enum: ['student', 'tutor', 'representative', 'admin']
  },
  status: {
    type: String,
    enum: ['Pending Verification', 'Verified', 'Rejected', 'Under Review', 'Flagged'],
    default: 'Pending Verification'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  downloadCount: {
    type: Number,
    default: 0,
    min: 0
  },
  currentVersion: {
    type: Number,
    default: 1,
    min: 1
  },
  isHidden: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt on save
MaterialSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for faster queries
MaterialSchema.index({ uploadedBy: 1 });
MaterialSchema.index({ status: 1 });
MaterialSchema.index({ module: 1 });
MaterialSchema.index({ isHidden: 1 });
MaterialSchema.index({ createdAt: -1 });
MaterialSchema.index({ downloadCount: -1 });

// Text index for search functionality
MaterialSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Material', MaterialSchema);
