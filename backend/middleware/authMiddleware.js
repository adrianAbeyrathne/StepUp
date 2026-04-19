const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');

/**
 * Middleware to protect routes - verifies JWT token
 * Attaches authenticated user to req.user
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route. Please provide a valid token.'
      });
    }

    const normalizeRole = (role = 'Student') => {
      const value = String(role || '').trim().toLowerCase();
      if (value === 'tutor') return 'Tutor';
      if (value === 'representative') return 'Representative';
      if (value === 'lecturer') return 'Lecturer';
      if (value === 'admin') return 'Admin';
      return 'Student';
    };

    // Handle mock tokens for development (format: mock_token_USER_ID)
    if (token.startsWith('mock_token_')) {
      const userId = token.replace('mock_token_', '');

      // Prefer frontend-provided identity headers to map/create a persistent Mongo user.
      const emailHeader = String(req.headers['x-user-email'] || '').trim().toLowerCase();
      const nameHeader = String(req.headers['x-user-name'] || '').trim();
      const roleHeader = String(req.headers['x-user-role'] || '').trim();

      const email = emailHeader || `dev_${userId}@stepup.local`;
      const name = nameHeader || 'Development User';
      const role = normalizeRole(roleHeader || 'Student');

      const dbConnected = mongoose.connection && mongoose.connection.readyState === 1;
      if (!dbConnected) {
        req.user = {
          _id: userId,
          id: userId,
          name,
          email,
          role,
          trustScore: 0,
          isVerified: false
        };
        return next();
      }

      let user = await User.findOne({ email });
      if (!user) {
        // Create a deterministic development user so ObjectId references remain valid.
        user = await User.create({
          name,
          email,
          password: `DevPass@${userId}`,
          role
        });
      }

      req.user = user;
      return next();
    }

    try {
      // Verify JWT token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token (exclude password)
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User not found. Token is invalid.'
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Invalid or expired token.'
      });
    }
  } catch (error) {
    next(error);
  }
};
