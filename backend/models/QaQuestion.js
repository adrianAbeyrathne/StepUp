const mongoose = require('mongoose');

const qaAttachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 }
  },
  { _id: false }
);

const qaReportSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reason: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const qaAnswerSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    answeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    attachments: { type: [qaAttachmentSchema], default: [] },
    upvotedBy: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] },
    reports: { type: [qaReportSchema], default: [] }
  },
  { timestamps: true }
);

const qaQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    askedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    attachments: { type: [qaAttachmentSchema], default: [] },
    answers: { type: [qaAnswerSchema], default: [] },
    reports: { type: [qaReportSchema], default: [] }
  },
  { timestamps: true }
);

qaQuestionSchema.index({ createdAt: -1 });
qaQuestionSchema.index({ askedBy: 1 });

module.exports = mongoose.model('QaQuestion', qaQuestionSchema);
