const express = require('express');
const {
  getMyResults,
  getAllResults,
  getResultById,
  getStudentProgress,
} = require('../controllers/resultController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my-results', getMyResults);
router.get('/progress', getStudentProgress);
router.get('/', authorize('admin'), getAllResults);
router.get('/:id', getResultById);

module.exports = router;
