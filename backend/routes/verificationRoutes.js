const express = require('express');
const router = express.Router();
const {
  verifyMaterial,
  rejectMaterial,
  reviewMaterial,
  getPendingMaterials
} = require('../controllers/verificationController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

// All verification routes require authentication and specific roles
router.put(
  '/:id/verify',
  protect,
  roleMiddleware('Lecturer', 'Representative', 'Admin'),
  verifyMaterial
);

router.put(
  '/:id/reject',
  protect,
  roleMiddleware('Lecturer', 'Representative', 'Admin'),
  rejectMaterial
);

router.put(
  '/:id/review',
  protect,
  roleMiddleware('Admin'),
  reviewMaterial
);

router.get(
  '/pending',
  protect,
  roleMiddleware('Lecturer', 'Representative', 'Admin'),
  getPendingMaterials
);

module.exports = router;
