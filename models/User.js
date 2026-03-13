const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'faculty', 'admin'], required: true },
  // Extra specific fields
  details: {
    dob: { type: String },
    department: { type: String },
    contact: { type: String },
    address: { type: String }
  },
  detailsSubmitted: { type: Boolean, default: false } // Relevant for student first login
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
