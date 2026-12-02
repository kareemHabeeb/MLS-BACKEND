const { Sequelize } = require('sequelize');
const path = require('path');

const dbPath = process.env.SQLITE_PATH || path.join(__dirname, '..', 'mles_database.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false,
});

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log(`SQLite connected: ${dbPath}`);
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
