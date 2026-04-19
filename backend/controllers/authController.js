const User = require('../models/User');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

function isDbConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

function normalizeRole(role = 'Student') {
  const value = String(role || '').trim().toLowerCase();
  if (value === 'tutor') return 'Tutor';
  if (value === 'representative') return 'Representative';
  if (value === 'lecturer') return 'Lecturer';
  if (value === 'admin') return 'Admin';
  return 'Student';
}

function inferRoleFromEmail(email = '') {
  return String(email || '').toLowerCase().includes('admin') ? 'Admin' : 'Student';
}

function base64Url(input) {
  return Buffer.from(String(input || ''), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function sendDevMockLogin(res, { email, name, role }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedRole = normalizeRole(role || inferRoleFromEmail(normalizedEmail));
  const fallbackName = String(name || normalizedEmail.split('@')[0] || 'Development User').trim() || 'Development User';
  const id = `dev_${base64Url(normalizedEmail).slice(0, 24)}`;
  const token = `mock_token_${base64Url(normalizedEmail)}`;

  return res.json({
    success: true,
    message: 'Login successful (development fallback)',
    data: {
      token,
      user: {
        id,
        name: fallbackName,
        fullName: fallbackName,
        email: normalizedEmail,
        role: normalizedRole,
        trustScore: 0
      }
    }
  });
}

function isBcryptHash(value) {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(String(value || ''));
}

function isDevSeedEmail(email) {
  const seeded = new Set([
    'tomhardy@gmail.com',
    'chucknorris@gmail.com',
    'johnwalker@gmail.com',
    'johnwick@gmail.com',
    'stepupadmin1@gmail.com',
    'trevorwallace@gmail.com',
    'travisscott@gmail.com',
    'zendayacolman@gmail.com',
    'dukedennis@gmail.com',
    'ishowspeed@gmail.com',
    'jimbeam@gmail.com'
  ]);
  return seeded.has(String(email || '').trim().toLowerCase());
}

function isAcceptedDevSeedPassword(password) {
  const accepted = new Set(['password123', 'Password123!', 'Admin123!']);
  return accepted.has(String(password || ''));
}

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const roleMap = {
      student: 'Student',
      tutor: 'Tutor',
      representative: 'Representative',
      rep: 'Representative',
      lecturer: 'Lecturer',
      admin: 'Admin'
    };
    const normalizedRole = roleMap[String(role || '').trim().toLowerCase()] || 'Student';

    // Validate required fields
    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: normalizedRole
    });

    // Generate JWT token
    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          trustScore: user.trustScore
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const userName = req.body.name || req.body.fullName || req.body.username || '';
    const normalizedEmail = String(email || '').trim().toLowerCase();

    void userName;

    // Validate email and password
    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    if (process.env.NODE_ENV !== 'production' && !isDbConnected()) {
      return sendDevMockLogin(res, {
        email: normalizedEmail,
        name: userName,
        role: req.body.role
      });
    }

    // Find user and include password field
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password and gracefully handle legacy non-bcrypt values.
    // If a legacy plain-text password matches, re-save to trigger model hashing.
    let isMatch = false;
    if (isBcryptHash(user.password)) {
      isMatch = await bcrypt.compare(password, user.password);
    } else {
      isMatch = String(password) === String(user.password || '');
      if (isMatch) {
        user.password = String(password);
        await user.save();
      }
    }

    // Dev-only compatibility: allow known seeded accounts to use either legacy demo password.
    if (
      !isMatch &&
      process.env.NODE_ENV !== 'production' &&
      isDevSeedEmail(normalizedEmail) &&
      isAcceptedDevSeedPassword(password)
    ) {
      isMatch = true;
      user.password = String(password);
      await user.save();
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = user.getSignedJwtToken();

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          fullName: user.name,
          email: user.email,
          role: user.role,
          trustScore: user.trustScore
        }
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      const dbDisconnected = !isDbConnected() || /ECONNREFUSED|Mongo|Mongoose|topology/i.test(String(error && error.message));
      if (dbDisconnected) {
        return sendDevMockLogin(res, {
          email: String(req.body?.email || '').trim().toLowerCase(),
          name: req.body?.name || req.body?.fullName || req.body?.username || '',
          role: req.body?.role
        });
      }
    }
    next(error);
  }
};

/**
 * @desc    Get current logged in user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
exports.getProfile = async (req, res, next) => {
  try {
    // req.user is set by protect middleware
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustScore: user.trustScore,
        isVerified: user.isVerified,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile (name and email only)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;

    // Fields that can be updated
    const fieldsToUpdate = {};
    if (name) fieldsToUpdate.name = name;
    if (email) fieldsToUpdate.email = email;

    // Check if email is already taken by another user
    if (email && email !== req.user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use'
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true
      }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustScore: user.trustScore
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot password - generates reset token
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email'
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email'
      });
    }

    // Generate reset token
    const resetToken = user.getResetPasswordToken();

    // Save user with reset token
    await user.save({ validateBeforeSave: false });

    // In production, you would send this via email
    // For now, we'll return it in the response (NOT SECURE - for development only)
    res.json({
      success: true,
      message: 'Password reset token generated. In production, this would be sent via email.',
      data: {
        resetToken, // Remove this in production
        // Include a reset URL format for the frontend
        resetUrl: `/api/auth/reset-password/${resetToken}`
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide token and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Hash the token from request to compare with database
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Find user with valid reset token
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    // Set new password
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    // Generate new JWT token
    const jwtToken = user.getSignedJwtToken();

    res.json({
      success: true,
      message: 'Password reset successful',
      data: {
        token: jwtToken
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Import legacy users from frontend localStorage into MongoDB
 * @route   POST /api/auth/import-legacy-users
 * @access  Public (development migration utility)
 */
exports.importLegacyUsers = async (req, res, next) => {
  try {
    const users = Array.isArray(req.body?.users) ? req.body.users : [];

    if (users.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a non-empty users array'
      });
    }

    const roleMap = {
      student: 'Student',
      tutor: 'Tutor',
      representative: 'Representative',
      rep: 'Representative',
      lecturer: 'Lecturer',
      admin: 'Admin'
    };

    const report = {
      imported: 0,
      skippedExisting: 0,
      skippedInvalid: 0,
      failed: 0,
      failedUsers: []
    };

    for (const rawUser of users) {
      const name = String(rawUser?.fullName || rawUser?.name || '').trim();
      const email = String(rawUser?.email || '').trim().toLowerCase();
      const plainPassword = String(rawUser?.password || '').trim();
      const passwordHash = String(rawUser?.passwordHash || '').trim();
      const password = passwordHash || plainPassword;
      const hasValidPassword = isBcryptHash(passwordHash) || (plainPassword && plainPassword.length >= 6) || isBcryptHash(plainPassword);
      const normalizedRole = roleMap[String(rawUser?.role || '').trim().toLowerCase()] || 'Student';

      if (!name || !email || !password || !hasValidPassword) {
        report.skippedInvalid += 1;
        continue;
      }

      const exists = await User.findOne({ email });
      if (exists) {
        report.skippedExisting += 1;
        continue;
      }

      try {
        await User.create({
          name,
          email,
          password,
          role: normalizedRole
        });
        report.imported += 1;
      } catch (error) {
        report.failed += 1;
        report.failedUsers.push({ email, reason: error.message });
      }
    }

    return res.json({
      success: true,
      message: 'Legacy user import completed',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get lightweight user list for development login hints
 * @route   GET /api/auth/dev/users
 * @access  Public (development only)
 */
exports.getDevUsers = async (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Not available in production'
    });
  }

  try {
    const users = await User.find({})
      .select('name email role trustScore')
      .sort({ createdAt: -1 })
      .limit(300);

    return res.json({
      success: true,
      data: users.map((user) => ({
        id: user._id,
        name: user.name,
        fullName: user.name,
        email: user.email,
        role: user.role,
        trustScore: user.trustScore
      }))
    });
  } catch (error) {
    next(error);
  }
};
