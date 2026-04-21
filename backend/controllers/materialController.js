const Material = require('../models/Material');
const MaterialVersion = require('../models/MaterialVersion');
const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { buildModerationResult } = require('../utils/contentModeration');
const { createNotification } = require('./notificationController');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Determine destination based on content type
    const contentType = req.body.contentType || 'General';
    const uploadPath = path.join('uploads', contentType.replace(/\s+/g, '-'));

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: userId_timestamp_originalname
    const uniqueName = `${req.user._id}_${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  }
});

// File filter - validate file types
const fileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|doc|docx|ppt|pptx|mp3|mp4|png|jpg|jpeg/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, MP3, and MP4 files are allowed.'));
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 // 10MB default
  },
  fileFilter: fileFilter
});

// Export upload middleware
exports.upload = upload;

/**
 * @desc    Upload a new material
 * @route   POST /api/materials/upload
 * @access  Private (role-based)
 */
exports.uploadMaterial = async (req, res, next) => {
  try {
    const { title, description, module, year, topic, contentType } = req.body;

    // Validate required fields
    if (!title || !description || !module || !year || !topic || !contentType) {
      // Delete uploaded file if validation fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: 'Please provide title, description, module, year, topic, and contentType'
      });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a file'
      });
    }

    // Role-based upload restrictions
    const restrictedTypes = ['Past Papers', 'Recordings'];
    if (restrictedTypes.includes(contentType)) {
      const allowedRoles = ['Tutor', 'Representative', 'Lecturer', 'Admin'];
      if (!allowedRoles.includes(req.user.role)) {
        // Delete uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(403).json({
          success: false,
          message: `Students can only upload Notes and Summaries. ${contentType} can only be uploaded by Tutors, Representatives, Lecturers, or Admins.`
        });
      }
    }

    // Pre-moderation check (block inappropriate language)
    const moderation = buildModerationResult({
      title,
      description,
      topic,
    });

    if (moderation.isBlocked) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      await createNotification(
        req.user._id,
        'Upload Blocked',
        `Your upload was blocked due to inappropriate language (${moderation.matches.join(', ')}).`,
        'system',
        { type: 'pre-moderation', matches: moderation.matches },
        '/upload',
      );
      return res.status(400).json({
        success: false,
        message: 'Upload blocked due to inappropriate language.'
      });
    }

    // Create material
    const material = await Material.create({
      title,
      description,
      module,
      year,
      topic,
      contentType,
      fileUrl: req.file.path.replace(/\\/g, '/'), // Normalize path separators
      fileName: req.file.originalname,
      fileSize: `${Math.round(req.file.size / 1024)} KB`,
      uploadedBy: req.user._id,
      uploaderRole: String(req.user.role || 'student').toLowerCase(),
      status: 'Pending Verification',
      currentVersion: 1
    });

    // Create initial version entry (version 1)
    await MaterialVersion.create({
      materialId: material._id,
      versionNumber: 1,
      fileUrl: material.fileUrl,
      fileName: material.fileName,
      fileSize: material.fileSize,
      changelog: 'Initial upload',
      uploadedBy: req.user._id
    });

    // TODO: Send notification to Admin about new upload
    // This will be implemented in the notifications phase

    // Populate uploader info
    await material.populate('uploadedBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Material uploaded successfully. It will be reviewed by administrators.',
      data: material
    });
  } catch (error) {
    // Delete uploaded file if database operation fails
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * @desc    Get all materials with filters, search, sort, and pagination
 * @route   GET /api/materials
 * @access  Private
 */
exports.getMaterials = async (req, res, next) => {
  try {
    const {
      module,
      year,
      topic,
      contentType,
      status,
      search,
      sort = 'newest',
      page = 1,
      limit = 20
    } = req.query;

    // Build query
    const query = { isHidden: false }; // Don't show hidden materials

    if (module) query.module = module;
    if (year) query.year = parseInt(year);
    if (topic) query.topic = topic;
    if (contentType) query.contentType = contentType;
    if (status) query.status = status;

    // Text search
    if (search) {
      query.$text = { $search: search };
    }

    // Build sort
    let sortOption = {};
    switch (sort) {
      case 'newest':
        sortOption = { createdAt: -1 };
        break;
      case 'mostDownloaded':
        sortOption = { downloadCount: -1 };
        break;
      case 'mostRelevant':
        if (search) {
          sortOption = { score: { $meta: 'textScore' } };
        } else {
          sortOption = { createdAt: -1 };
        }
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100); // Max 100 items per page
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const materials = await Material.find(query)
      .populate('uploadedBy', 'name email role')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    // Get total count for pagination
    const total = await Material.countDocuments(query);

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

/**
 * @desc    Get single material by ID
 * @route   GET /api/materials/:id
 * @access  Private
 */
exports.getMaterialById = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)
      .populate('uploadedBy', 'name email role trustScore');

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Don't show hidden materials unless user is admin
    if (material.isHidden && req.user.role !== 'Admin') {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    res.json({
      success: true,
      data: material
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update material metadata (not file)
 * @route   PUT /api/materials/:id
 * @access  Private (Owner or Admin)
 */
exports.updateMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check ownership or admin role
    if (material.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this material'
      });
    }

    // Only allow updates if status is Pending
    if (material.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update material that has been verified or rejected. Upload a new version instead.'
      });
    }

    // Fields that can be updated
    const { title, description, module, year, topic } = req.body;

    if (title) material.title = title;
    if (description) material.description = description;
    if (module) material.module = module;
    if (year) material.year = year;
    if (topic) material.topic = topic;

    material.updatedAt = Date.now();
    await material.save();

    res.json({
      success: true,
      message: 'Material updated successfully',
      data: material
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete material
 * @route   DELETE /api/materials/:id
 * @access  Private (Owner or Admin)
 */
exports.deleteMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Uploader can only delete if status is Pending
    if (material.uploadedBy.toString() === req.user._id.toString()) {
      if (material.status !== 'Pending') {
        return res.status(403).json({
          success: false,
          message: 'Cannot delete material that has been verified. Contact an admin.'
        });
      }
    }
    // Admin can delete any material
    else if (req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this material'
      });
    }

    // Delete file from storage if it exists
    if (fs.existsSync(material.fileUrl)) {
      fs.unlinkSync(material.fileUrl);
    }

    // Delete all versions of this material
    const versions = await MaterialVersion.find({ materialId: material._id });
    for (const version of versions) {
      if (fs.existsSync(version.fileUrl)) {
        fs.unlinkSync(version.fileUrl);
      }
      await MaterialVersion.deleteOne({ _id: version._id });
    }

    // Delete material
    await Material.deleteOne({ _id: material._id });

    // TODO: Notify uploader if deleted by admin

    res.json({
      success: true,
      message: 'Material deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download material (increments download count)
 * @route   GET /api/materials/:id/download
 * @access  Private
 */
exports.downloadMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Don't show hidden materials
    if (material.isHidden) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Only verified materials can be downloaded
    if (material.status !== 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'This material has not been verified yet and cannot be downloaded'
      });
    }

    // Check if file exists
    if (!fs.existsSync(material.fileUrl)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    // Increment download count
    material.downloadCount += 1;
    await material.save();

    // Return file download URL
    res.json({
      success: true,
      message: 'Download ready',
      data: {
        downloadUrl: `/${material.fileUrl.replace(/\\/g, '/')}`,
        filename: path.basename(material.fileUrl),
        contentType: material.contentType
      }
    });
  } catch (error) {
    next(error);
  }
};
