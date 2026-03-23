const Material = require('../models/Material');
const User = require('../models/User');

/**
 * @desc    Verify a material (mark as Verified)
 * @route   PUT /api/verification/:id/verify
 * @access  Private (Lecturer, Representative, Admin)
 */
exports.verifyMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check if already verified
    if (material.status === 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'Material is already verified'
      });
    }

    // Update material status
    material.status = 'Verified';
    material.updatedAt = Date.now();
    await material.save();

    // Update uploader's trust score (+5)
    const uploader = await User.findById(material.uploadedBy);
    if (uploader) {
      uploader.trustScore = Math.min(uploader.trustScore + 5, 100); // Cap at 100
      await uploader.save();
    }

    // TODO: Send notification to uploader about verification
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Material verified successfully. Uploader trust score increased by 5.',
      data: material
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a material (mark as Rejected)
 * @route   PUT /api/verification/:id/reject
 * @access  Private (Lecturer, Representative, Admin)
 */
exports.rejectMaterial = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Update material status
    material.status = 'Rejected';
    material.updatedAt = Date.now();
    await material.save();

    // TODO: Send notification to uploader about rejection with reason
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Material rejected successfully.',
      data: {
        material,
        reason: reason || 'No reason provided'
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark material as Under Review
 * @route   PUT /api/verification/:id/review
 * @access  Private (Admin)
 */
exports.reviewMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Update material status
    material.status = 'Under Review';
    material.updatedAt = Date.now();
    await material.save();

    res.json({
      success: true,
      message: 'Material marked as under review',
      data: material
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all pending materials for verification
 * @route   GET /api/verification/pending
 * @access  Private (Lecturer, Representative, Admin)
 */
exports.getPendingMaterials = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const skip = (pageNum - 1) * limitNum;

    // Find materials with Pending or Under Review status
    const materials = await Material.find({
      status: { $in: ['Pending', 'Under Review'] }
    })
      .populate('uploadedBy', 'name email role trustScore')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Material.countDocuments({
      status: { $in: ['Pending', 'Under Review'] }
    });

    res.json({
      success: true,
      data: {
        materials,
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
