const Material = require('../models/Material');
const MaterialVersion = require('../models/MaterialVersion');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for version uploads
const versionStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join('uploads', 'versions');

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: materialId_versionNum_timestamp_originalname
    const material = req.material; // Attached by middleware
    const versionNum = material.currentVersion + 1;
    const uniqueName = `${material._id}_v${versionNum}_${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  }
});

const versionFileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|doc|docx|mp3|mp4/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, MP3, and MP4 files are allowed.'));
  }
};

const versionUpload = multer({
  storage: versionStorage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760
  },
  fileFilter: versionFileFilter
});

exports.versionUpload = versionUpload;

/**
 * @desc    Upload a new version of a material
 * @route   POST /api/versions/:materialId/upload
 * @access  Private (Owner or Admin)
 */
exports.uploadNewVersion = async (req, res, next) => {
  try {
    const { materialId } = req.params;
    const { changelog } = req.body;

    // Check if material exists
    const material = await Material.findById(materialId);

    if (!material) {
      // Delete uploaded file if material not found
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check ownership or admin role
    if (material.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to upload a new version of this material'
      });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a file'
      });
    }

    // Increment version number
    const newVersionNumber = material.currentVersion + 1;

    // Create new version entry
    const version = await MaterialVersion.create({
      materialId: material._id,
      versionNumber: newVersionNumber,
      fileUrl: req.file.path.replace(/\\/g, '/'),
      changelog: changelog || 'No changelog provided',
      uploadedBy: req.user._id
    });

    // Update material
    material.currentVersion = newVersionNumber;
    material.fileUrl = version.fileUrl; // Update to latest version
    material.updatedAt = Date.now();
    await material.save();

    // TODO: Notify users who downloaded previous versions
    // This will be implemented in the notifications phase

    await version.populate('uploadedBy', 'name email');

    res.status(201).json({
      success: true,
      message: `Version ${newVersionNumber} uploaded successfully.`,
      data: version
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
 * @desc    Get version history for a material
 * @route   GET /api/versions/:materialId
 * @access  Private
 */
exports.getVersionHistory = async (req, res, next) => {
  try {
    const { materialId } = req.params;

    // Check if material exists
    const material = await Material.findById(materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Get all versions sorted by version number descending
    const versions = await MaterialVersion.find({ materialId })
      .populate('uploadedBy', 'name email')
      .sort({ versionNumber: -1 });

    res.json({
      success: true,
      data: {
        material: {
          id: material._id,
          title: material.title,
          currentVersion: material.currentVersion
        },
        versions
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download a specific version of a material
 * @route   GET /api/versions/:materialId/:versionNumber/download
 * @access  Private
 */
exports.downloadVersion = async (req, res, next) => {
  try {
    const { materialId, versionNumber } = req.params;

    // Find the specific version
    const version = await MaterialVersion.findOne({
      materialId,
      versionNumber: parseInt(versionNumber)
    });

    if (!version) {
      return res.status(404).json({
        success: false,
        message: 'Version not found'
      });
    }

    // Check if file exists
    if (!fs.existsSync(version.fileUrl)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    // Return file download URL
    res.json({
      success: true,
      message: 'Download ready',
      data: {
        downloadUrl: `/${version.fileUrl.replace(/\\/g, '/')}`,
        filename: path.basename(version.fileUrl),
        versionNumber: version.versionNumber,
        changelog: version.changelog
      }
    });
  } catch (error) {
    next(error);
  }
};
