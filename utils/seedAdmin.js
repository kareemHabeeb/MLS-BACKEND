require('dotenv').config();
const { connectDB } = require('../config/db');
const { User } = require('../models');

const seedAdmin = async () => {
  await connectDB();

  const email = process.env.ADMIN_EMAIL || 'admin@mles.edu';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const fullName = process.env.ADMIN_NAME || 'System Administrator';

  const existing = await User.findOne({ where: { email: email.toLowerCase() } });
  if (existing) {
    console.log(`Admin account already exists: ${email}`);
    process.exit(0);
  }

  await User.create({
    fullName,
    email: email.toLowerCase(),
    password,
    role: 'admin',
    profile: {
      department: 'Computer Science',
      bio: 'Course Lecturer & MLES Administrator',
    },
  });

  console.log(`Admin account created: ${email}`);
  process.exit(0);
};

seedAdmin().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
