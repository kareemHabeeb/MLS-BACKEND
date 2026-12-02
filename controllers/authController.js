const { validationResult } = require('express-validator');
const { User } = require('../models');
const generateToken = require('../utils/generateToken');

const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { fullName, email, password, matricNumber, department, level } = req.body;

    const existingUser = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      password,
      role: 'student',
      profile: {
        matricNumber: matricNumber || '',
        department: department || '',
        level: level || '',
        phone: '',
        bio: '',
      },
    });

    const token = generateToken(user.id);

    res.status(201).json({
      token,
      user: {
        _id: user.id,
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        profile: user.profile,
        registrationDate: user.registrationDate,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user.id);

    res.json({
      token,
      user: {
        _id: user.id,
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        profile: user.profile,
        registrationDate: user.registrationDate,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  res.json({ user: req.user });
};

module.exports = { register, login, getMe };
