const express = require('express');
const router = express.Router();
const {
  uploadNewVersion,
  getVersionHistory,
  downloadVersion,
  versionUpload
} = require('../controllers/versionController');
const { protect } = require('../middleware/authMiddleware');
const Material = require('../models/Material');

// Middleware to attach material to request (for version upload)
const attachMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }
    req.material = material;
    next();
  } catch (error) {
    next(error);
  }
};

// Version routes
router.post(
  '/:materialId/upload',
  protect,
  attachMaterial,
  versionUpload.single('file'),
  uploadNewVersion
);

router.get('/:materialId', protect, getVersionHistory);

router.get('/:materialId/:versionNumber/download', protect, downloadVersion);

module.exports = router;
