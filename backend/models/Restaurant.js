const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
    maxlength: [200, 'Name cannot exceed 200 characters'],
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  description: { type: String, maxlength: 1000 },
  cuisine: [{
    type: String,
    enum: ['Indian', 'Chinese', 'Italian', 'Mexican', 'American', 'Japanese',
           'Thai', 'Mediterranean', 'Fast Food', 'Desserts', 'Beverages', 'Other'],
  }],
  images: [{ type: String }],
  coverImage: { type: String, default: '' },

  // GeoJSON location — required for 2dsphere queries
  location: {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: (v) => v.length === 2 && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zip: { type: String },
    country: { type: String, default: 'India' },
  },

  // Operating hours
  operatingHours: {
    monday: { open: String, close: String, isClosed: Boolean },
    tuesday: { open: String, close: String, isClosed: Boolean },
    wednesday: { open: String, close: String, isClosed: Boolean },
    thursday: { open: String, close: String, isClosed: Boolean },
    friday: { open: String, close: String, isClosed: Boolean },
    saturday: { open: String, close: String, isClosed: Boolean },
    sunday: { open: String, close: String, isClosed: Boolean },
  },

  // Ratings & stats
  avgRating: { type: Number, default: 0, min: 0, max: 5 },
  totalReviews: { type: Number, default: 0 },
  totalOrders: { type: Number, default: 0 },

  // Features
  isOpen: { type: Boolean, default: true },
  acceptsReservations: { type: Boolean, default: false },
  hasDelivery: { type: Boolean, default: true },
  deliveryFee: { type: Number, default: 30 },
  minOrderAmount: { type: Number, default: 100 },
  avgDeliveryTime: { type: Number, default: 30 }, // in minutes

  // Tags / events
  tags: [{ type: String }],
  upcomingEvents: [{
    title: String,
    description: String,
    date: Date,
    price: Number,
    maxCapacity: Number,
    registeredCount: { type: Number, default: 0 },
  }],

  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// 2dsphere index for geospatial queries
RestaurantSchema.index({ location: '2dsphere' });
RestaurantSchema.index({ cuisine: 1 });
RestaurantSchema.index({ avgRating: -1 });
RestaurantSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Restaurant', RestaurantSchema);
