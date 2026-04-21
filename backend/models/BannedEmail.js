const mongoose = require('mongoose');

const bannedEmailSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  reason: { type: String, trim: true },
  bannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  bannedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('BannedEmail', bannedEmailSchema);
