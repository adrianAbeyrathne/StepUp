const Report = require('../models/Report');
const Material = require('../models/Material');
const User = require('../models/User');
const BannedEmail = require('../models/BannedEmail');
const { createNotification } = require('./notificationController');
const fs = require('fs');

/**
 * @desc    Submit a report for a material
 * @route   POST /api/reports
 * @access  Private
 */
exports.submitReport = async (req, res, next) => {
  try {
    const { materialId, reason, additionalInfo } = req.body;

    // Validate required fields
    if (!materialId || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Please provide materialId and reason'
      });
    }

    // Check if material exists
    const material = await Material.findById(materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check if user already reported this material
    const existingReport = await Report.findOne({
      materialId,
      reportedBy: req.user._id
    });

    if (existingReport) {
      return res.status(400).json({
        success: false,
        message: 'You have already reported this material'
      });
    }

    // Create report
    const report = await Report.create({
      materialId,
      reportedBy: req.user._id,
      reason,
      additionalInfo,
      status: 'Pending',
      adminAction: 'None'
    });

    // Automatically change material status to "Under Review"
    material.status = 'Under Review';
    material.updatedAt = Date.now();
    await material.save();

    const admins = await User.find({ role: 'Admin' }).select('_id');
    if (admins.length > 0) {
      const { createBulkNotifications } = require('./notificationController');
      await createBulkNotifications(
        admins.map((admin) => admin._id),
        'New Report Submitted',
        `A report was submitted for ${material.title}.`,
        'moderation',
        { reportId: report._id },
        '/admin?tab=moderation',
      );
    }

    await report.populate('materialId', 'title contentType');
    await report.populate('reportedBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully. Administrators have been notified.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all reports (with filters)
 * @route   GET /api/reports
 * @access  Private (Admin only)
 */
exports.getReports = async (req, res, next) => {
  try {
    const { status, materialId, reportedBy, page = 1, limit = 20 } = req.query;

    // Build query
    const query = {};
    if (status) query.status = status;
    if (materialId) query.materialId = materialId;
    if (reportedBy) query.reportedBy = reportedBy;

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const skip = (pageNum - 1) * limitNum;

    // Get reports
    const reports = await Report.find(query)
      .populate('materialId', 'title contentType status uploadedBy')
      .populate('reportedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      data: {
        reports,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve report (keep material, mark report resolved)
 * @route   PUT /api/reports/:id/approve
 * @access  Private (Admin only)
 */
exports.approveReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Update report
    report.status = 'Resolved';
    report.adminAction = 'Approved';
    await report.save();

    // Set material back to Verified (if it was verified before)
    const material = await Material.findById(report.materialId);
    if (material) {
      material.status = 'Verified';
      material.updatedAt = Date.now();
      await material.save();
    }

    if (material?.uploadedBy) {
      await createNotification(
        material.uploadedBy,
        'Report Reviewed',
        'Your material report was reviewed and the content remains available.',
        'system',
        { reportId: report._id },
        `/library/${material._id}`,
      );
    }

    res.json({
      success: true,
      message: 'Report approved. Material remains available.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Hide material (mark as hidden)
 * @route   PUT /api/reports/:id/hide
 * @access  Private (Admin only)
 */
exports.hideMaterial = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Update report
    report.status = 'Resolved';
    report.adminAction = 'Hidden';
    await report.save();

    // Hide material (don't delete it, just hide from public view)
    const material = await Material.findById(report.materialId);
    if (material) {
      material.status = 'Rejected';
      material.isHidden = true;
      material.updatedAt = Date.now();
      await material.save();
    }

    if (material?.uploadedBy) {
      await createNotification(
        material.uploadedBy,
        'Content Hidden',
        'Your material was hidden after a report review. Please review the guidelines.',
        'system',
        { reportId: report._id },
        `/library/${material._id}`,
      );
    }

    res.json({
      success: true,
      message: 'Material hidden from public view. Report marked as resolved.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove material completely (delete material and file)
 * @route   PUT /api/reports/:id/remove
 * @access  Private (Admin only)
 */
exports.removeMaterial = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id).populate('materialId');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const material = await Material.findById(report.materialId);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Update uploader's trust score (-10)
    const uploader = await User.findById(material.uploadedBy);
    if (uploader) {
      uploader.trustScore = Math.max(uploader.trustScore - 10, 0); // Floor at 0
      await uploader.save();
    }

    // Delete file from storage
    if (fs.existsSync(material.fileUrl)) {
      fs.unlinkSync(material.fileUrl);
    }

    // Delete material from database
    await Material.deleteOne({ _id: material._id });

    // Update report
    report.status = 'Resolved';
    report.adminAction = 'Removed';
    await report.save();

    if (uploader) {
      await createNotification(
        uploader._id,
        'Content Removed',
        'Your material was removed after a report review. Please avoid inappropriate content.',
        'system',
        { reportId: report._id },
        '/profile',
      );
    }

    res.json({
      success: true,
      message: 'Material removed successfully. Uploader trust score decreased by 10.',
      data: {
        report,
        uploaderTrustScore: uploader ? uploader.trustScore : null
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Warn uploader based on report
 * @route   PUT /api/reports/:id/warn
 * @access  Private (Admin only)
 */
exports.warnUploader = async (req, res, next) => {
  try {
    const { message } = req.body || {};
    const report = await Report.findById(req.params.id).populate('materialId');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const material = await Material.findById(report.materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    report.status = 'Resolved';
    report.adminAction = 'Warned';
    await report.save();

    await createNotification(
      material.uploadedBy,
      'Warning Issued',
      message || 'Your material violates content guidelines. Please review and avoid inappropriate content.',
      'system',
      { reportId: report._id },
      `/library/${material._id}`,
    );

    res.json({
      success: true,
      message: 'Warning sent to uploader.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Ban uploader based on report
 * @route   PUT /api/reports/:id/ban
 * @access  Private (Admin only)
 */
exports.banUploader = async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    const report = await Report.findById(req.params.id).populate('materialId');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const material = await Material.findById(report.materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    const uploader = await User.findById(material.uploadedBy);
    if (!uploader) {
      return res.status(404).json({
        success: false,
        message: 'Uploader not found'
      });
    }

    uploader.isBanned = true;
    uploader.banReason = String(reason || 'Policy violation').trim();
    uploader.bannedAt = new Date();
    await uploader.save();

    if (uploader.email) {
      await BannedEmail.findOneAndUpdate(
        { email: String(uploader.email || '').trim().toLowerCase() },
        { email: String(uploader.email || '').trim().toLowerCase(), reason: uploader.banReason, bannedBy: req.user?._id, bannedAt: uploader.bannedAt },
        { upsert: true, new: true }
      );
    }

    report.status = 'Resolved';
    report.adminAction = 'Banned';
    await report.save();

    await createNotification(
      uploader._id,
      'Account Banned',
      `Your account has been banned. Reason: ${uploader.banReason}.`,
      'system',
      { reportId: report._id },
      '/profile',
    );

    res.json({
      success: true,
      message: 'Uploader banned.',
      data: report
    });
  } catch (error) {
    next(error);
  }
};
