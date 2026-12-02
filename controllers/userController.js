const { User, Enrollment, QuizResult } = require('../models');

const getUsers = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.role) {
      where.role = req.query.role;
    }
    const users = await User.findAll({
      where,
      attributes: { exclude: ['password'] },
      order: [['registrationDate', 'DESC']],
    });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { fullName, profile } = req.body;
    if (fullName) user.fullName = fullName.trim();
    if (profile && typeof profile === 'object') {
      const currentProfile = user.profile || {};
      user.profile = {
        ...currentProfile,
        matricNumber: profile.matricNumber ?? currentProfile.matricNumber ?? '',
        department: profile.department ?? currentProfile.department ?? '',
        level: profile.level ?? currentProfile.level ?? '',
        phone: profile.phone ?? currentProfile.phone ?? '',
        bio: profile.bio ?? currentProfile.bio ?? '',
      };
    }

    await user.save();
    const updated = await User.findByPk(user.id, {
      attributes: { exclude: ['password'] },
    });
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (String(user.id) === String(req.user.id)) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    await Enrollment.destroy({ where: { studentId: user.id } });
    await QuizResult.destroy({ where: { studentId: user.id } });
    await user.destroy();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserById, updateUser, deleteUser };
