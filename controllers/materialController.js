const fs = require('fs');
const path = require('path');
const { Material, Course, Enrollment, User } = require('../models');

const verifyCourseAccess = async (user, courseId) => {
  if (user.role === 'admin') return true;
  const enrollment = await Enrollment.findOne({
    where: { studentId: user.id, courseId },
  });
  return Boolean(enrollment);
};

const getMaterialsByCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const hasAccess = await verifyCourseAccess(req.user, courseId);
    if (!hasAccess) {
      return res.status(403).json({ message: 'You must be enrolled in this course to view materials' });
    }

    const materials = await Material.findAll({
      where: { courseId },
      include: [{ model: User, as: 'uploadedBy', attributes: ['id', 'fullName'] }],
      order: [['uploadDate', 'DESC']],
    });
    res.json(materials);
  } catch (error) {
    next(error);
  }
};

const getAllMaterials = async (req, res, next) => {
  try {
    const materials = await Material.findAll({
      include: [
        { model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] },
        { model: User, as: 'uploadedBy', attributes: ['id', 'fullName'] },
      ],
      order: [['uploadDate', 'DESC']],
    });
    res.json(materials);
  } catch (error) {
    next(error);
  }
};

const uploadMaterialHandler = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    const { title, description, courseId } = req.body;
    if (!title || !courseId) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Title and courseId are required' });
    }

    const course = await Course.findByPk(courseId);
    if (!course) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Course not found' });
    }

    const material = await Material.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      filePath: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      courseId,
      uploadedById: req.user.id,
    });

    const populated = await Material.findByPk(material.id, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'courseCode'] }],
    });
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    const fullPath = path.join(__dirname, '..', 'uploads', material.filePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    await material.destroy();
    res.json({ message: 'Material deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const downloadMaterial = async (req, res, next) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    const hasAccess = await verifyCourseAccess(req.user, material.courseId);
    if (!hasAccess) {
      return res.status(403).json({ message: 'You are not authorized to download this material' });
    }

    const fullPath = path.join(__dirname, '..', 'uploads', material.filePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    const inline = req.query.inline === 'true';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(material.originalName)}"`
    );

    fs.createReadStream(fullPath).pipe(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMaterialsByCourse,
  getAllMaterials,
  uploadMaterialHandler,
  deleteMaterial,
  downloadMaterial,
};
