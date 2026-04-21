const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');
const {
  getAdminUsers,
  warnUser,
  banUser,
  unbanUser,
} = require('../controllers/adminUserController');

const router = express.Router();

router.get('/', protect, roleMiddleware('Admin'), getAdminUsers);
router.post('/:id/warn', protect, roleMiddleware('Admin'), warnUser);
router.post('/:id/ban', protect, roleMiddleware('Admin'), banUser);
router.post('/:id/unban', protect, roleMiddleware('Admin'), unbanUser);

module.exports = router;
