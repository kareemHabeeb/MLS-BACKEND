const express = require('express');
const {
  getQuizzesByCourse,
  getAllQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin'), getAllQuizzes);
router.get('/course/:courseId', getQuizzesByCourse);
router.get('/:id', getQuizById);
router.post('/', authorize('admin'), createQuiz);
router.put('/:id', authorize('admin'), updateQuiz);
router.delete('/:id', authorize('admin'), deleteQuiz);
router.post('/:id/submit', submitQuiz);

module.exports = router;
