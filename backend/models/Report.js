const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: [true, 'Material ID is required']
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reporter ID is required']
  },
  reason: {
    type: String,
    required: [true, 'Please provide a reason for reporting'],
    enum: {
      values: ['Incorrect Content', 'Inappropriate', 'Duplicate', 'Copyright Issue', 'Other'],
      message: '{VALUE} is not a valid report reason'
    }
  },
  comments: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Reviewed', 'Resolved'],
    default: 'Pending'
  },
  adminAction: {
    type: String,
    enum: ['None', 'Approved', 'Hidden', 'Removed'],
    default: 'None'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for faster queries
ReportSchema.index({ materialId: 1 });
ReportSchema.index({ reportedBy: 1 });
ReportSchema.index({ status: 1 });
ReportSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Report', ReportSchema);
