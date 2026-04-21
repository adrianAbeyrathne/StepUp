const User = require('../models/User');
const BannedEmail = require('../models/BannedEmail');
const { createNotification } = require('./notificationController');

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

exports.getAdminUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('name email role trustScore isVerified isBanned banReason bannedAt createdAt');
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

exports.warnUser = async (req, res, next) => {
  try {
    const { message } = req.body || {};
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await createNotification(
      user._id,
      'Warning Issued',
      message || 'Your content violated our guidelines. Please review and avoid inappropriate language.',
      'system',
      { warning: true },
      '/profile',
    );

    res.json({ success: true, message: 'Warning sent.' });
  } catch (error) {
    next(error);
  }
};

exports.banUser = async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isBanned = true;
    user.banReason = String(reason || 'Policy violation').trim();
    user.bannedAt = new Date();
    await user.save();

    const email = normalizeEmail(user.email);
    if (email) {
      await BannedEmail.findOneAndUpdate(
        { email },
        { email, reason: user.banReason, bannedBy: req.user?._id, bannedAt: user.bannedAt },
        { upsert: true, new: true }
      );
    }

    await createNotification(
      user._id,
      'Account Banned',
      `Your account has been banned. Reason: ${user.banReason}.`,
      'system',
      { banned: true },
      '/profile',
    );

    res.json({ success: true, message: 'User banned.' });
  } catch (error) {
    next(error);
  }
};

exports.unbanUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    await user.save();

    const email = normalizeEmail(user.email);
    if (email) {
      await BannedEmail.deleteOne({ email });
    }

    res.json({ success: true, message: 'User unbanned.' });
  } catch (error) {
    next(error);
  }
};
