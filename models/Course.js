const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Course = sequelize.define(
  'Course',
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
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    courseCode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      set(val) {
        this.setDataValue('courseCode', String(val).toUpperCase().trim());
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    image: {
      type: DataTypes.STRING,
      defaultValue: '',
    },
    createdById: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    timestamps: true,
    createdAt: 'creationDate',
    updatedAt: 'updatedAt',
  }
);

module.exports = Course;
