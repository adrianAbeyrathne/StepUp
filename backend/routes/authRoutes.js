const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getProfile,
  updateProfile,
  forgotPassword,
  resetPassword,
  importLegacyUsers,
  getDevUsers
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/import-legacy-users', importLegacyUsers);
router.get('/dev/users', getDevUsers);

router.post('/dev/reset-password', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Not available in production'
    });
  }
  try {
    const { email, newPassword } = req.body;
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user) return res.status(404).json({
      success: false,
      message: 'User not found'
    });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(String(newPassword || ''), salt);
    await user.save();
    res.json({
      success: true,
      message: `Password reset for ${user.name}`
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
});

// Protected routes
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

module.exports = router;
