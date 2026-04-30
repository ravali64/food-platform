const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false, // Don't return password by default
  },
  role: {
    type: String,
    enum: ['customer', 'merchant', 'courier', 'admin'],
    default: 'customer',
  },
  phone: { type: String, trim: true },
  avatar: { type: String, default: '' },

  // Gamification
  reviewPoints: { type: Number, default: 0 },
  reviewBadge: {
    type: String,
    enum: ['Newbie', 'Foodie', 'Critic', 'Expert', 'Legend'],
    default: 'Newbie',
  },

  // Address for delivery
  addresses: [{
    label: String,
    street: String,
    city: String,
    state: String,
    zip: String,
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
    },
    isDefault: { type: Boolean, default: false },
  }],

  // For merchants: linked restaurant
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },

  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with stored hash
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT token
UserSchema.methods.getSignedToken = function () {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// Update badge based on points
UserSchema.methods.updateBadge = function () {
  const points = this.reviewPoints;
  if (points >= 500) this.reviewBadge = 'Legend';
  else if (points >= 200) this.reviewBadge = 'Expert';
  else if (points >= 100) this.reviewBadge = 'Critic';
  else if (points >= 30) this.reviewBadge = 'Foodie';
  else this.reviewBadge = 'Newbie';
};

module.exports = mongoose.model('User', UserSchema);
