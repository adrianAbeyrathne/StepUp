const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

const {
  upload,
  getQuestions,
  createQuestion,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  addAnswer,
  updateAnswer,
  deleteAnswer,
  toggleUpvote,
  reportQuestion,
  reportAnswer
} = require('../controllers/qaController');

router.get('/questions', protect, getQuestions);
router.post('/questions', protect, upload.array('attachments', 3), createQuestion);
router.get('/questions/:id', protect, getQuestionById);
router.patch('/questions/:id', protect, updateQuestion);
router.delete('/questions/:id', protect, deleteQuestion);
router.post('/questions/:id/report', protect, reportQuestion);

router.post('/questions/:id/answers', protect, upload.array('attachments', 3), addAnswer);
router.patch('/questions/:id/answers/:answerId', protect, updateAnswer);
router.delete('/questions/:id/answers/:answerId', protect, deleteAnswer);
router.post('/questions/:id/answers/:answerId/upvote', protect, toggleUpvote);
router.post('/questions/:id/answers/:answerId/report', protect, reportAnswer);

module.exports = router;
