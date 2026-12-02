const User = require('./User');
const Course = require('./Course');
const Enrollment = require('./Enrollment');
const Material = require('./Material');
const Quiz = require('./Quiz');
const QuizResult = require('./QuizResult');

Course.belongsTo(User, { as: 'createdBy', foreignKey: 'createdById' });
Enrollment.belongsTo(User, { as: 'student', foreignKey: 'studentId' });
Enrollment.belongsTo(Course, { as: 'course', foreignKey: 'courseId' });
Material.belongsTo(Course, { as: 'course', foreignKey: 'courseId' });
Material.belongsTo(User, { as: 'uploadedBy', foreignKey: 'uploadedById' });
Quiz.belongsTo(Course, { as: 'course', foreignKey: 'courseId' });
Quiz.belongsTo(User, { as: 'createdBy', foreignKey: 'createdById' });
QuizResult.belongsTo(User, { as: 'student', foreignKey: 'studentId' });
QuizResult.belongsTo(Quiz, { as: 'quiz', foreignKey: 'quizId' });
QuizResult.belongsTo(Course, { as: 'course', foreignKey: 'courseId' });

module.exports = {
  User,
  Course,
  Enrollment,
  Material,
  Quiz,
  QuizResult,
};
