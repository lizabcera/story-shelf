const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: { type: String, trim: true },
  username: { type: String, unique: true, trim: true },
  email: { type: String, unique: true, trim: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '/uploads/default-avatar.png' },   // relative URL
  cover: { type: String, default: '/uploads/default-cover.jpg' },
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);