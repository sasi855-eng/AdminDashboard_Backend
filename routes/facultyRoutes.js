const express = require('express');
const Mark = require('../models/Mark');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secretcode123';

const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token, authorization denied' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'faculty') return res.status(403).json({ message: 'Access denied' });
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Get all students
router.get('/students', authMiddleware, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('name email details');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Submit marks for a student
router.post('/marks', authMiddleware, async (req, res) => {
  try {
    const { studentId, subject, marksObtained, totalMarks, semester } = req.body;
    const mark = new Mark({
      studentId,
      facultyId: req.user.id,
      subject,
      marksObtained,
      totalMarks,
      semester
    });
    await mark.save();
    res.json({ message: 'Marks added successfully', mark });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get marks entered by this faculty
router.get('/marks', authMiddleware, async (req, res) => {
  try {
    const marks = await Mark.find({ facultyId: req.user.id }).populate('studentId', 'name email');
    res.json(marks);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
