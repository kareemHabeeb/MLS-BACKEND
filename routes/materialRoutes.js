const express = require('express');
const {
  getMaterialsByCourse,
  getAllMaterials,
  uploadMaterialHandler,
  deleteMaterial,
  downloadMaterial,
} = require('../controllers/materialController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadMaterial } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin'), getAllMaterials);
router.get('/course/:courseId', getMaterialsByCourse);
router.post('/', authorize('admin'), uploadMaterial.single('file'), uploadMaterialHandler);
router.delete('/:id', authorize('admin'), deleteMaterial);
router.get('/:id/download', downloadMaterial);

module.exports = router;
