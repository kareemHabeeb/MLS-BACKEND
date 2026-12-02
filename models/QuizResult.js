const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const QuizResult = sequelize.define(
  'QuizResult',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    _id: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.getDataValue('id');
      },
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quizId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    courseId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    submittedAnswers: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    score: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    totalQuestions: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    percentage: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    timestamps: true,
    createdAt: 'submissionDate',
    updatedAt: 'updatedAt',
    indexes: [
      {
        unique: true,
        fields: ['studentId', 'quizId'],
      },
    ],
  }
);

module.exports = QuizResult;
