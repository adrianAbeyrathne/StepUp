const QaQuestion = require('../models/QaQuestion');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_WORDS = 200;
const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_POST = 3;

function countWords(text) {
  const value = String(text || '').trim();
  if (!value) return 0;
  return value.split(/\s+/).filter(Boolean).length;
}

function isOverWordLimit(text) {
  return countWords(text) > MAX_WORDS;
}

function toAttachment(file) {
  return {
    url: String(file.path || '').replace(/\\/g, '/'),
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size
  };
}

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // best effort
  }
}

function cleanupUploadedFiles(files) {
  (Array.isArray(files) ? files : []).forEach((file) => safeUnlink(file?.path));
}

// Configure multer for Q&A attachments
const qaUploadStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join('uploads', 'qa');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const base = path.basename(file.originalname || 'attachment');
    const uniqueName = `${req.user._id}_${Date.now()}_${base}`;
    cb(null, uniqueName);
  }
});

const qaFileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|doc|docx|ppt|pptx|mp3|mp4|png|jpg|jpeg/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  cb(new Error('Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, MP3, MP4, PNG, JPG, and JPEG files are allowed.'));
};

const upload = multer({
  storage: qaUploadStorage,
  // Keep the global server error handler behavior consistent; enforce 6MB in controller for accuracy.
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  fileFilter: qaFileFilter
});

exports.upload = upload;

exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await QaQuestion.find({})
      .populate('askedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: questions });
  } catch (error) {
    next(error);
  }
};

exports.createQuestion = async (req, res, next) => {
  try {
    const questionText = String(req.body?.question || '').trim();
    const files = Array.isArray(req.files) ? req.files : [];

    if (!questionText) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Question is required' });
    }

    if (isOverWordLimit(questionText)) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Question cannot exceed 200 words' });
    }

    if (files.length > MAX_ATTACHMENTS_PER_POST) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: `Maximum ${MAX_ATTACHMENTS_PER_POST} attachments allowed` });
    }

    const tooLarge = files.find((file) => (file?.size || 0) > MAX_ATTACHMENT_BYTES);
    if (tooLarge) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Attachment size must be 6MB or less' });
    }

    const created = await QaQuestion.create({
      question: questionText,
      askedBy: req.user._id,
      attachments: files.map(toAttachment),
      answers: [],
      reports: []
    });

    await created.populate('askedBy', 'name email role');

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    cleanupUploadedFiles(req.files);
    next(error);
  }
};

exports.getQuestionById = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id)
      .populate('askedBy', 'name email role')
      .populate('answers.answeredBy', 'name email role');

    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    // Sort answers by upvotes desc (then newest)
    const sortedAnswers = [...(question.answers || [])].sort((a, b) => {
      const aUpvotes = Array.isArray(a.upvotedBy) ? a.upvotedBy.length : 0;
      const bUpvotes = Array.isArray(b.upvotedBy) ? b.upvotedBy.length : 0;
      if (bUpvotes !== aUpvotes) return bUpvotes - aUpvotes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const payload = question.toObject();
    payload.answers = sortedAnswers;

    res.json({ success: true, data: payload });
  } catch (error) {
    next(error);
  }
};

exports.updateQuestion = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    if (!question.askedBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Only the author can update this question' });
    }

    const nextText = String(req.body?.question || '').trim();
    if (!nextText) {
      return res.status(400).json({ success: false, message: 'Question is required' });
    }
    if (isOverWordLimit(nextText)) {
      return res.status(400).json({ success: false, message: 'Question cannot exceed 200 words' });
    }

    question.question = nextText;
    await question.save();
    await question.populate('askedBy', 'name email role');

    res.json({ success: true, data: question });
  } catch (error) {
    next(error);
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    if (!question.askedBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Only the author can delete this question' });
    }

    await question.deleteOne();
    res.json({ success: true, message: 'Question deleted' });
  } catch (error) {
    next(error);
  }
};

exports.addAnswer = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const answerText = String(req.body?.text || '').trim();
    const files = Array.isArray(req.files) ? req.files : [];

    if (!answerText) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Answer is required' });
    }

    if (isOverWordLimit(answerText)) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Answer cannot exceed 200 words' });
    }

    if (files.length > MAX_ATTACHMENTS_PER_POST) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: `Maximum ${MAX_ATTACHMENTS_PER_POST} attachments allowed` });
    }

    const tooLarge = files.find((file) => (file?.size || 0) > MAX_ATTACHMENT_BYTES);
    if (tooLarge) {
      cleanupUploadedFiles(files);
      return res.status(400).json({ success: false, message: 'Attachment size must be 6MB or less' });
    }

    question.answers.push({
      text: answerText,
      answeredBy: req.user._id,
      attachments: files.map(toAttachment),
      upvotedBy: [],
      reports: []
    });

    await question.save();
    const refreshed = await QaQuestion.findById(question._id)
      .populate('askedBy', 'name email role')
      .populate('answers.answeredBy', 'name email role');

    res.status(201).json({ success: true, data: refreshed });
  } catch (error) {
    cleanupUploadedFiles(req.files);
    next(error);
  }
};

exports.updateAnswer = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const answer = question.answers.id(req.params.answerId);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    if (!answer.answeredBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Only the author can update this answer' });
    }

    const nextText = String(req.body?.text || '').trim();
    if (!nextText) {
      return res.status(400).json({ success: false, message: 'Answer is required' });
    }
    if (isOverWordLimit(nextText)) {
      return res.status(400).json({ success: false, message: 'Answer cannot exceed 200 words' });
    }

    answer.text = nextText;
    await question.save();

    const refreshed = await QaQuestion.findById(question._id)
      .populate('askedBy', 'name email role')
      .populate('answers.answeredBy', 'name email role');

    res.json({ success: true, data: refreshed });
  } catch (error) {
    next(error);
  }
};

exports.deleteAnswer = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const answer = question.answers.id(req.params.answerId);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    if (!answer.answeredBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Only the author can delete this answer' });
    }

    answer.deleteOne();
    await question.save();
    res.json({ success: true, message: 'Answer deleted' });
  } catch (error) {
    next(error);
  }
};

exports.toggleUpvote = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const answer = question.answers.id(req.params.answerId);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    const userId = req.user._id;
    const existingIndex = (answer.upvotedBy || []).findIndex((id) => id.equals(userId));
    if (existingIndex >= 0) {
      answer.upvotedBy.splice(existingIndex, 1);
    } else {
      answer.upvotedBy.push(userId);
    }

    await question.save();
    res.json({
      success: true,
      data: {
        answerId: String(answer._id),
        upvotes: Array.isArray(answer.upvotedBy) ? answer.upvotedBy.length : 0,
        hasUpvoted: (answer.upvotedBy || []).some((id) => id.equals(userId))
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.reportQuestion = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const already = (question.reports || []).some((r) => r.reportedBy?.equals(req.user._id));
    if (already) {
      return res.status(400).json({ success: false, message: 'You have already reported this question' });
    }

    question.reports.push({
      reportedBy: req.user._id,
      reason: String(req.body?.reason || '').trim()
    });
    await question.save();

    res.json({ success: true, message: 'Question reported' });
  } catch (error) {
    next(error);
  }
};

exports.reportAnswer = async (req, res, next) => {
  try {
    const question = await QaQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const answer = question.answers.id(req.params.answerId);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    const already = (answer.reports || []).some((r) => r.reportedBy?.equals(req.user._id));
    if (already) {
      return res.status(400).json({ success: false, message: 'You have already reported this answer' });
    }

    answer.reports.push({
      reportedBy: req.user._id,
      reason: String(req.body?.reason || '').trim()
    });
    await question.save();

    res.json({ success: true, message: 'Answer reported' });
  } catch (error) {
    next(error);
  }
};
