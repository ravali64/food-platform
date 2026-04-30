const mongoose = require('mongoose');

const MenuItemSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true,
  },
  description: { type: String, maxlength: 500 },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  category: {
    type: String,
    required: true,
    enum: ['Starters', 'Main Course', 'Breads', 'Rice', 'Desserts',
           'Beverages', 'Combos', 'Sides', 'Salads', 'Soups'],
  },
  image: { type: String, default: '' },
  isVeg: { type: Boolean, default: true },
  isAvailable: { type: Boolean, default: true },
  isPopular: { type: Boolean, default: false },

  // Nutritional info (optional)
  nutrition: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
  },

  // Customization options
  addons: [{
    name: String,
    options: [{ label: String, price: Number }],
    required: { type: Boolean, default: false },
    multiSelect: { type: Boolean, default: false },
  }],

  preparationTime: { type: Number, default: 15 }, // minutes
  spiceLevel: { type: Number, min: 0, max: 3, default: 1 }, // 0=none,1=mild,2=medium,3=hot
}, { timestamps: true });

MenuItemSchema.index({ restaurant: 1, category: 1 });
MenuItemSchema.index({ name: 'text' });

module.exports = mongoose.model('MenuItem', MenuItemSchema);
