const mongoose = require('mongoose');

const ClassroomMemberSchema = new mongoose.Schema({
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['Owner', 'Member'],
    default: 'Member'
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['Active', 'Pending', 'Removed'],
    default: 'Active'
  },
  flowType: {
    type: String,
    enum: ['direct', 'invitation', 'join_request'],
    default: 'direct'
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  respondedAt: {
    type: Date
  },
  responseStatus: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected', 'Approved', 'Denied'],
    default: 'Pending'
  }
});

// Compound index to ensure user can only have one membership per classroom
ClassroomMemberSchema.index({ classroomId: 1, userId: 1 }, { unique: true });

// Indexes for faster queries
ClassroomMemberSchema.index({ classroomId: 1, status: 1 });
ClassroomMemberSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('ClassroomMember', ClassroomMemberSchema);
