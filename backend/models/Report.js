const mongoose = require('mongoose')

const reportSchema = new mongoose.Schema({
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: [true, 'Material ID is required']
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reporter is required']
  },
  reason: {
    type: String,
    required: [true, 'Reason is required'],
    enum: [
      'Incorrect Content',
      'Inappropriate',
      'Duplicate',
      'Copyright Issue',
      'Other'
    ]
  },
  comments: {
    type: String,
    trim: true,
    maxlength: [300, 'Comments cannot exceed 300 characters']
  },
  status: {
    type: String,
    default: 'Pending',
    enum: ['Pending', 'Reviewed', 'Resolved']
  },
  adminAction: {
    type: String,
    default: 'None',
    enum: ['None', 'Approved', 'Hidden', 'Removed', 'Warned', 'Banned']
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: { type: Date }
}, { timestamps: true })

// Indexes for faster queries
reportSchema.index({ materialId: 1 })
reportSchema.index({ status: 1 })
reportSchema.index({ reportedBy: 1 })

module.exports = mongoose.model('Report', reportSchema)