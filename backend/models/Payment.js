const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  paymentIntentId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  userName: { type: String, trim: true },
  userEmail: { type: String, trim: true, lowercase: true },
  classroomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
  },
  classroomName: { type: String, trim: true },
  amountLkr: { type: Number, required: true },
  currency: { type: String, default: 'lkr' },
  status: { type: String, default: 'succeeded' },
  method: { type: String, default: 'card' },
  paidAt: { type: Date, default: Date.now },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  tutorName: { type: String, trim: true },
  tutorCutLkr: { type: Number, default: 0 },
  platformCutLkr: { type: Number, default: 0 },
  payerName: { type: String, trim: true },
  payerEmail: { type: String, trim: true },
  payerPhone: { type: String, trim: true },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

paymentSchema.index({ paidAt: -1 });
paymentSchema.index({ userId: 1, paidAt: -1 });
paymentSchema.index({ classroomId: 1, paidAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
