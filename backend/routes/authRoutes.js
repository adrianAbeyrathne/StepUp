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

router.post('/dev/seed-test-accounts', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Not available in production'
    });
  }
  try {
    const User = require('../models/User');
    const testAccounts = [
      { name: 'Tom Hardy', email: 'tomhardy@gmail.com', password: 'Password123!', role: 'Student' },
      { name: 'Chuck Norris', email: 'chucknorris@gmail.com', password: 'Password123!', role: 'Student' },
      { name: 'John Walker', email: 'johnwalker@gmail.com', password: 'Password123!', role: 'Student' },
      { name: 'John Wick', email: 'johnwick@gmail.com', password: 'Password123!', role: 'Student' },
      { name: 'StepUp Admin', email: 'stepupadmin1@gmail.com', password: 'Admin123!', role: 'Admin' },
      { name: 'Trevor Wallace', email: 'trevorwallace@gmail.com', password: 'Password123!', role: 'Student' },
      { name: 'Travis Scott', email: 'travisscott@gmail.com', password: 'itsLit!123', role: 'Student' },
      { name: 'Zendaya Colman', email: 'zendayacolman@gmail.com', password: 'Spiderman@123', role: 'Student' },
      { name: 'Duke Dennis', email: 'dukedennis@gmail.com', password: 'Duke!123', role: 'Student' },
      { name: 'IShowSpeed', email: 'ishowspeed@gmail.com', password: 'Ishowspeed!123', role: 'Student' },
      { name: 'Jim Beam', email: 'jimbeam@gmail.com', password: 'JimBeam@123', role: 'Student' }
    ];

    const report = { created: 0, updated: 0, errors: [] };
    for (const account of testAccounts) {
      try {
        const exists = await User.findOne({ email: account.email }).select('+password');
        if (exists) {
          exists.name = account.name;
          exists.role = account.role;
          exists.password = account.password;
          await exists.save();
          report.updated += 1;
        } else {
          await User.create(account);
          report.created += 1;
        }
      } catch (err) {
        report.errors.push({ email: account.email, error: err.message });
      }
    }

    res.json({
      success: true,
      message: 'Test accounts seeded',
      data: report,
      note: 'Seeded account passwords restored for legacy users (dev login also accepts legacy compatibility passwords)'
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
