const express = require('express');
const User = require('../models/User');
const Mark = require('../models/Mark');
const Complaint = require('../models/Complaint');
const jwt = require('jsonwebtoken');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secretcode123';

const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token, authorization denied' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};


router.post('/details', authMiddleware, async (req, res) => {
  try {
    const { dob, department, contact, address } = req.body;
    const user = await User.findById(req.user.id);
    user.details = { dob, department, contact, address };
    user.detailsSubmitted = true;
    await user.save();
    res.json({ message: 'Details updated successfully', user });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});


router.get('/results', authMiddleware, async (req, res) => {
  try {
    const marks = await Mark.find({ studentId: req.user.id }).populate('facultyId', 'name');
    res.json(marks);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});


router.post('/complaints', authMiddleware, async (req, res) => {
  try {
    const { title, description } = req.body;
    const complaint = new Complaint({ studentId: req.user.id, title, description });
    await complaint.save();
    res.json({ message: 'Complaint raised successfully', complaint });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});


router.get('/complaints', authMiddleware, async (req, res) => {
  try {
    const complaints = await Complaint.find({ studentId: req.user.id });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
