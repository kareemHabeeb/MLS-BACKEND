const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const materialFileFilter = (req, file, cb) => {
  const allowedMimes = ['application/pdf'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedMimes.includes(file.mimetype) && ext === '.pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed for lecture materials'), false);
  }
};

const maxFileSizeMB = Number(process.env.MAX_FILE_SIZE_MB || 20);

const uploadMaterial = multer({
  storage,
  fileFilter: materialFileFilter,
  limits: { fileSize: maxFileSizeMB * 1024 * 1024 },
});

module.exports = { uploadMaterial, uploadDir };
