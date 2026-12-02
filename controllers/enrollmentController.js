const { Enrollment, Course, User } = require('../models');

const enrollInCourse = async (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!courseId) {
      return res.status(400).json({ message: 'courseId is required' });
    }

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const existing = await Enrollment.findOne({
      where: {
        studentId: req.user.id,
        courseId,
      },
    });
    if (existing) {
      return res.status(409).json({ message: 'You are already enrolled in this course' });
    }

    const enrollment = await Enrollment.create({
      studentId: req.user.id,
      courseId,
    });

    const populated = await Enrollment.findByPk(enrollment.id, {
      include: [{ model: Course, as: 'course' }],
    });
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

const getMyCourses = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.findAll({
      where: { studentId: req.user.id },
      include: [
        {
          model: Course,
          as: 'course',
          include: [{ model: User, as: 'createdBy', attributes: ['id', 'fullName', 'email'] }],
        },
      ],
      order: [['enrollmentDate', 'DESC']],
    });

    res.json(enrollments);
  } catch (error) {
    next(error);
  }
};

module.exports = { enrollInCourse, getMyCourses };
