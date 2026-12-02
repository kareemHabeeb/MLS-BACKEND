require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { connectDB } = require('../config/db');
const { User, Course, Material, Quiz } = require('../models');

const createSamplePdf = (filename, title, bodyText) => {
  const uploadDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const filePath = path.join(uploadDir, filename);

  // Minimal valid PDF document
  const streamContent = `BT /F1 16 Tf 50 750 Td (${title}) Tj 0 -30 Td /F1 12 Tf (${bodyText}) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${streamContent.length} >> stream
${streamContent}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000380 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
450
%%EOF`;

  fs.writeFileSync(filePath, pdf);
  return Buffer.byteLength(pdf);
};

const seedDemoData = async () => {
  await connectDB();

  const admin = await User.findOne({ where: { role: 'admin' } });
  if (!admin) {
    console.error('No admin user found. Run "npm run seed" first.');
    process.exit(1);
  }

  const demoCourses = [
    {
      courseCode: 'COM 111',
      title: 'Introduction to Computing',
      description:
        'Fundamental concepts of computer systems, hardware architecture, operating systems, and problem-solving for ND 1 students.',
    },
    {
      courseCode: 'COM 211',
      title: 'Mobile Application Development',
      description:
        'Design and development of responsive mobile-first web and Android-compatible learning applications.',
    },
    {
      courseCode: 'GNS 101',
      title: 'Use of English & Communication',
      description:
        'Academic writing, comprehension, grammar, and technical communication skills for polytechnic undergraduates.',
    },
  ];

  const createdCourses = [];
  for (const item of demoCourses) {
    const [course] = await Course.findOrCreate({
      where: { courseCode: item.courseCode },
      defaults: { ...item, createdById: admin.id },
    });
    createdCourses.push(course);
  }

  // Create sample PDF materials
  const materialSpecs = [
    {
      course: createdCourses[0],
      title: 'Week 1: Computer Hardware & Software Basics',
      description: 'Overview of CPU, memory, storage devices, and system software.',
      filename: 'demo-com111-week1.pdf',
      originalName: 'COM111_Week1_Hardware_Software.pdf',
      bodyText: 'Lecture Note: Hardware components include CPU, RAM, and I/O devices.',
    },
    {
      course: createdCourses[1],
      title: 'Week 1: Mobile-First UI & PWA Fundamentals',
      description: 'Introduction to responsive layouts, service workers, and web manifests.',
      filename: 'demo-com211-week1.pdf',
      originalName: 'COM211_Week1_Mobile_PWA.pdf',
      bodyText: 'Lecture Note: PWAs combine web reach with mobile app capabilities.',
    },
    {
      course: createdCourses[2],
      title: 'Week 1: Effective Academic Writing',
      description: 'Sentence structure, paragraphing, and formal report writing.',
      filename: 'demo-gns101-week1.pdf',
      originalName: 'GNS101_Week1_Academic_Writing.pdf',
      bodyText: 'Lecture Note: Clear topic sentences improve technical writing.',
    },
  ];

  for (const spec of materialSpecs) {
    const existingMat = await Material.findOne({
      where: { courseId: spec.course.id, title: spec.title },
    });
    if (!existingMat) {
      const size = createSamplePdf(spec.filename, spec.title, spec.bodyText);
      await Material.create({
        title: spec.title,
        description: spec.description,
        filePath: spec.filename,
        originalName: spec.originalName,
        fileType: 'application/pdf',
        fileSize: size,
        courseId: spec.course.id,
        uploadedById: admin.id,
      });
    }
  }

  // Create sample quizzes
  const quizSpecs = [
    {
      course: createdCourses[0],
      title: 'COM 111: Computing Fundamentals Quiz',
      description: 'Test your understanding of basic computer architecture.',
      duration: 10,
      questions: [
        {
          _id: crypto.randomUUID(),
          questionText: 'Which component is known as the brain of the computer?',
          options: ['RAM', 'CPU', 'Hard Disk', 'Monitor'],
          correctAnswerIndex: 1,
        },
        {
          _id: crypto.randomUUID(),
          questionText: 'Which of the following is volatile memory?',
          options: ['SSD', 'ROM', 'RAM', 'Flash Drive'],
          correctAnswerIndex: 2,
        },
        {
          _id: crypto.randomUUID(),
          questionText: 'What does OS stand for in computing?',
          options: ['Open Source', 'Operating System', 'Optical Sensor', 'Output Signal'],
          correctAnswerIndex: 1,
        },
      ],
    },
    {
      course: createdCourses[1],
      title: 'COM 211: Mobile & PWA Assessment',
      description: 'Short quiz on mobile-first web design and PWAs.',
      duration: 10,
      questions: [
        {
          _id: crypto.randomUUID(),
          questionText: 'What file defines a Progressive Web App name and icons?',
          options: ['package.json', 'manifest.json', 'tsconfig.json', 'server.js'],
          correctAnswerIndex: 1,
        },
        {
          _id: crypto.randomUUID(),
          questionText: 'Which technology enables offline asset caching in a PWA?',
          options: ['Service Worker', 'LocalStorage only', 'WebSocket', 'Cookies'],
          correctAnswerIndex: 0,
        },
      ],
    },
  ];

  for (const qSpec of quizSpecs) {
    const existingQuiz = await Quiz.findOne({
      where: { courseId: qSpec.course.id, title: qSpec.title },
    });
    if (!existingQuiz) {
      await Quiz.create({
        title: qSpec.title,
        description: qSpec.description,
        courseId: qSpec.course.id,
        duration: qSpec.duration,
        questions: qSpec.questions,
        createdById: admin.id,
      });
    }
  }

  console.log('Demo courses, PDF materials, and quizzes seeded successfully!');
  process.exit(0);
};

seedDemoData().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
