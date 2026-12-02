const { validationResult } = require('express-validator');
const { Course, User, Enrollment, Material, Quiz, QuizResult } = require('../models');

const getCourses = async (req, res, next) => {
  try {
    const courses = await Course.findAll({
      include: [{ model: User, as: 'createdBy', attributes: ['id', 'fullName', 'email'] }],
      order: [['creationDate', 'DESC']],
    });
    res.json(courses);
  } catch (error) {
    next(error);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findByPk(req.params.id, {
      include: [{ model: User, as: 'createdBy', attributes: ['id', 'fullName', 'email'] }],
    });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json(course);
  } catch (error) {
    next(error);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { title, courseCode, description, image } = req.body;
    const course = await Course.create({
      title,
      courseCode: courseCode.toUpperCase(),
      description,
      image: image || '',
      createdById: req.user.id,
    });

    res.status(201).json(course);
  } catch (error) {
    next(error);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findByPk(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const { title, courseCode, description, image } = req.body;
    if (title !== undefined) course.title = title;
    if (courseCode !== undefined) course.courseCode = courseCode.toUpperCase();
    if (description !== undefined) course.description = description;
    if (image !== undefined) course.image = image;

    await course.save();
    res.json(course);
  } catch (error) {
    next(error);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findByPk(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    await Enrollment.destroy({ where: { courseId: course.id } });
    await Material.destroy({ where: { courseId: course.id } });
    await Quiz.destroy({ where: { courseId: course.id } });
    await QuizResult.destroy({ where: { courseId: course.id } });
    await course.destroy();

    res.json({ message: 'Course and associated resources deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCourses, getCourseById, createCourse, updateCourse, deleteCourse };
