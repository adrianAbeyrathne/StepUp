const express = require('express');
const router = express.Router();
const {
  uploadMaterial,
  getMaterials,
  getMaterialById,
  updateMaterial,
  deleteMaterial,
  downloadMaterial,
  upload
} = require('../controllers/materialController');
const { protect } = require('../middleware/authMiddleware');

// All material routes require authentication
router.post('/upload', protect, upload.single('file'), uploadMaterial);
router.get('/', protect, getMaterials);
router.get('/:id', protect, getMaterialById);
router.put('/:id', protect, updateMaterial);
router.delete('/:id', protect, deleteMaterial);
router.get('/:id/download', protect, downloadMaterial);

module.exports = router;
