const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');
const {
  getAdminAnalyticsOverview,
  getAdminPaymentRecords,
  downloadAdminAnalyticsReport,
} = require('../controllers/adminAnalyticsController');

const router = express.Router();

router.get('/overview', protect, roleMiddleware('Admin'), getAdminAnalyticsOverview);
router.get('/payments', protect, roleMiddleware('Admin'), getAdminPaymentRecords);
router.get('/report', protect, roleMiddleware('Admin'), downloadAdminAnalyticsReport);

module.exports = router;
