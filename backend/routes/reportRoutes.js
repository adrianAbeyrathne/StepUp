const express = require('express');
const router = express.Router();
const {
  submitReport,
  getReports,
  approveReport,
  hideMaterial,
  removeMaterial
} = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

// Submit report - any authenticated user
router.post('/', protect, submitReport);

// Admin-only routes
router.get('/', protect, roleMiddleware('Admin'), getReports);
router.put('/:id/approve', protect, roleMiddleware('Admin'), approveReport);
router.put('/:id/hide', protect, roleMiddleware('Admin'), hideMaterial);
router.put('/:id/remove', protect, roleMiddleware('Admin'), removeMaterial);

module.exports = router;
