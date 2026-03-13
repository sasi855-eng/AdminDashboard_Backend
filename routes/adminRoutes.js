const express = require('express');
const Complaint = require('../models/Complaint');
const Mark = require('../models/Mark');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { GoogleGenAI } = require('@google/genai');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secretcode123';

const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token, authorization denied' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

router.get('/complaints', authMiddleware, async (req, res) => {
  try {
    const complaints = await Complaint.find().populate('studentId', 'name email');
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/calculate-result', authMiddleware, async (req, res) => {
  const { studentId } = req.body;
  try {
    const student = await User.findById(studentId);
    const marks = await Mark.find({ studentId });
    
    if (!marks || marks.length === 0) {
      return res.status(400).json({ message: 'No marks found for this student.' });
    }

    
    const marksList = marks.map(m => `${m.subject}: ${m.marksObtained}/${m.totalMarks}`).join(', ');
    
    const prompt = `Calculate the overall result and CGPA on a 10-point scale for a student with the following marks: ${marksList}. 
    Provide the response in a JSON format with exactly three fields: "cgpa" (number), "status" (string like "Pass" or "Fail"), and "summary" (a short string summarizing the performance). Do not include any other markdown or text outside the JSON block.`;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    let resultText = response.text;
    
    if(resultText.startsWith('```json')) {
        resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    }
    
    const jsonResult = JSON.parse(resultText);
    res.json(jsonResult);
    
  } catch (err) {
    console.error('Error in AI calculation:', err);
    res.status(500).json({ message: 'Error calculating result', error: err.message });
  }
});


router.get('/students', authMiddleware, async (req, res) => {
    try {
      const students = await User.find({ role: 'student' }).select('name email');
      res.json(students);
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
});

module.exports = router;
