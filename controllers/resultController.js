const { Op } = require('sequelize');
const { QuizResult, Enrollment, Course, Quiz, User } = require('../models');

const getMyResults = async (req, res, next) => {
  try {
    const results = await QuizResult.findAll({
      where: { studentId: req.user.id },
      include: [
        { model: Quiz, as: 'quiz', attributes: ['id', 'title', 'duration'] },
        { model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] },
      ],
      order: [['submissionDate', 'DESC']],
    });
    res.json(results);
  } catch (error) {
    next(error);
  }
};

const getAllResults = async (req, res, next) => {
  try {
    const results = await QuizResult.findAll({
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email', 'profile'] },
        { model: Quiz, as: 'quiz', attributes: ['id', 'title', 'duration'] },
        { model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] },
      ],
      order: [['submissionDate', 'DESC']],
    });
    res.json(results);
  } catch (error) {
    next(error);
  }
};

const getResultById = async (req, res, next) => {
  try {
    const result = await QuizResult.findByPk(req.params.id, {
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email', 'profile'] },
        { model: Quiz, as: 'quiz', attributes: ['id', 'title', 'description', 'duration', 'questions'] },
        { model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] },
      ],
    });

    if (!result) {
      return res.status(404).json({ message: 'Quiz result not found' });
    }

    if (req.user.role !== 'admin' && String(result.studentId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getStudentProgress = async (req, res, next) => {
  try {
    const [totalAvailableCourses, enrollments, results] = await Promise.all([
      Course.count(),
      Enrollment.findAll({
        where: { studentId: req.user.id },
        include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
      }),
      QuizResult.findAll({
        where: { studentId: req.user.id },
        include: [
          { model: Quiz, as: 'quiz', attributes: ['id', 'title'] },
          { model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] },
        ],
        order: [['submissionDate', 'DESC']],
      }),
    ]);

    const enrolledCourseIds = enrollments.map((e) => e.courseId).filter(Boolean);
    const totalAvailableQuizzes =
      enrolledCourseIds.length > 0
        ? await Quiz.count({ where: { courseId: { [Op.in]: enrolledCourseIds } } })
        : 0;

    const completedQuizzes = results.length;
    const averageScore =
      completedQuizzes > 0
        ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / completedQuizzes)
        : 0;

    res.json({
      totalAvailableCourses,
      enrolledCoursesCount: enrollments.length,
      totalAvailableQuizzes,
      completedQuizzes,
      averageScore,
      recentResults: results.slice(0, 5),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyResults, getAllResults, getResultById, getStudentProgress };
