const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  createClassroomPaymentIntent,
  confirmClassroomPayment,
  downloadClassroomPaymentReceipt,
} = require('../controllers/paymentController');

const router = express.Router();

router.post('/classrooms/:classroomId/create-intent', protect, createClassroomPaymentIntent);
router.post('/classrooms/:classroomId/confirm', protect, confirmClassroomPayment);
router.get('/classrooms/:classroomId/receipt/:paymentIntentId', protect, downloadClassroomPaymentReceipt);

module.exports = router;
