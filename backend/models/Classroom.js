const mongoose = require('mongoose');

const ClassroomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a classroom name'],
    trim: true,
    maxlength: [100, 'Classroom name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  module: {
    type: String,
    required: [true, 'Please provide a module'],
    trim: true
  },
  privacy: {
    type: String,
    required: [true, 'Please provide a privacy setting'],
    enum: {
      values: ['Private', 'Shared'],
      message: '{VALUE} is not a valid privacy setting'
    }
  },
  tags: [{
    type: String
  }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  joinRequests: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending'
    }
  }],
  pinnedResources: [{
    type: String
  }],
  price: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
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
ClassroomSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes
ClassroomSchema.index({ owner: 1 });
ClassroomSchema.index({ members: 1 });
ClassroomSchema.index({ privacy: 1 });

module.exports = mongoose.model('Classroom', ClassroomSchema);
