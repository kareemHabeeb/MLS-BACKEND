const crypto = require('crypto');
const { Quiz, Course, Enrollment, QuizResult } = require('../models');

const normalizeQuestions = (questions) => {
  if (!Array.isArray(questions)) return [];
  return questions.map((q) => ({
    _id: q._id || crypto.randomUUID(),
    questionText: q.questionText,
    options: q.options,
    correctAnswerIndex: Number(q.correctAnswerIndex),
  }));
};

const sanitizeQuizForStudent = (quizInstance) => {
  const quiz = quizInstance.toJSON();
  quiz.questions = (quiz.questions || []).map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
  }));
  return quiz;
};

const getQuizzesByCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (req.user.role !== 'admin') {
      const enrolled = await Enrollment.findOne({
        where: { studentId: req.user.id, courseId },
      });
      if (!enrolled) {
        return res.status(403).json({ message: 'You must be enrolled in this course to view quizzes' });
      }
    }

    const quizzes = await Quiz.findAll({
      where: { courseId },
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
      order: [['creationDate', 'DESC']],
    });

    if (req.user.role === 'admin') {
      return res.json(quizzes);
    }

    res.json(quizzes.map(sanitizeQuizForStudent));
  } catch (error) {
    next(error);
  }
};

const getAllQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.findAll({
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
      order: [['creationDate', 'DESC']],
    });
    res.json(quizzes);
  } catch (error) {
    next(error);
  }
};

const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByPk(req.params.id, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
    });
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    if (req.user.role === 'admin') {
      return res.json(quiz);
    }

    const enrolled = await Enrollment.findOne({
      where: { studentId: req.user.id, courseId: quiz.courseId },
    });
    if (!enrolled) {
      return res.status(403).json({ message: 'You must be enrolled in this course to access this quiz' });
    }

    const existingAttempt = await QuizResult.findOne({
      where: {
        studentId: req.user.id,
        quizId: quiz.id,
      },
    });

    const sanitized = sanitizeQuizForStudent(quiz);
    sanitized.alreadyAttempted = Boolean(existingAttempt);
    if (existingAttempt) {
      sanitized.resultId = existingAttempt.id;
    }

    res.json(sanitized);
  } catch (error) {
    next(error);
  }
};

const createQuiz = async (req, res, next) => {
  try {
    const { title, description, courseId, duration, questions } = req.body;
    if (!title || !courseId || !duration) {
      return res.status(400).json({ message: 'Title, courseId, and duration are required' });
    }

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const quiz = await Quiz.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      courseId,
      duration: Number(duration),
      questions: normalizeQuestions(questions),
      createdById: req.user.id,
    });

    const populated = await Quiz.findByPk(quiz.id, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
    });
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByPk(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const { title, description, duration, questions, courseId } = req.body;
    if (title !== undefined) quiz.title = title.trim();
    if (description !== undefined) quiz.description = description.trim();
    if (duration !== undefined) quiz.duration = Number(duration);
    if (courseId !== undefined) quiz.courseId = courseId;
    if (Array.isArray(questions)) quiz.questions = normalizeQuestions(questions);

    await quiz.save();
    const populated = await Quiz.findByPk(quiz.id, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
    });
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByPk(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    await QuizResult.destroy({ where: { quizId: quiz.id } });
    await quiz.destroy();
    res.json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const submitQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByPk(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const enrolled = await Enrollment.findOne({
      where: { studentId: req.user.id, courseId: quiz.courseId },
    });
    if (!enrolled) {
      return res.status(403).json({ message: 'You must be enrolled in this course to submit this quiz' });
    }

    const existingAttempt = await QuizResult.findOne({
      where: {
        studentId: req.user.id,
        quizId: quiz.id,
      },
    });
    if (existingAttempt) {
      return res.status(409).json({
        message: 'You have already submitted this quiz',
        resultId: existingAttempt.id,
      });
    }

    if (!quiz.questions || quiz.questions.length === 0) {
      return res.status(400).json({ message: 'This quiz has no questions' });
    }

    const { answers } = req.body;
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ message: 'Submitted answers are required' });
    }

    let score = 0;
    const submittedAnswers = quiz.questions.map((q) => {
      const selected = answers[String(q._id)];
      const selectedOptionIndex = typeof selected === 'number' ? selected : -1;
      const isCorrect = selectedOptionIndex === q.correctAnswerIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q._id,
        selectedOptionIndex,
        isCorrect,
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const result = await QuizResult.create({
      studentId: req.user.id,
      quizId: quiz.id,
      courseId: quiz.courseId,
      submittedAnswers,
      score,
      totalQuestions,
      percentage,
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getQuizzesByCourse,
  getAllQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
};
