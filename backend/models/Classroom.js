const mongoose = require('mongoose')

const joinRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  requestedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    default: 'Pending',
    enum: ['Pending', 'Approved', 'Rejected']
  }
})

const classroomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Classroom name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 characters'],
    maxlength: [60, 'Name cannot exceed 60 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [300, 'Description cannot exceed 300 characters']
  },
  module: {
    type: String,
    required: [true, 'Module is required'],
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
    type: String,
    trim: true
  }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner is required']
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  joinRequests: [joinRequestSchema],
  pinnedResources: [{ type: String }],
  price: {
    type: Number,
    default: 0,
    min: [0, 'Price cannot be negative'],
    max: [1000, 'Price cannot exceed Rs. 1000']
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true })

// Indexes
classroomSchema.index({ owner: 1 })
classroomSchema.index({ members: 1 })
classroomSchema.index({ privacy: 1 })

module.exports = mongoose.model('Classroom', classroomSchema)