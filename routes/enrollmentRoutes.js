const express = require('express');
const { enrollInCourse, getMyCourses } = require('../controllers/enrollmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', enrollInCourse);
router.get('/my-courses', getMyCourses);

module.exports = router;
