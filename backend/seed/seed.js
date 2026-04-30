/**
 * Seed script — populates MongoDB with sample restaurants, menu items, users
 * Run: node seed/seed.js
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/food_platform';

const seed = async () => {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    MenuItem.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  // Create users
  const passwordHash = await bcrypt.hash('password123', 12);

  const [customer, merchant1, merchant2] = await User.insertMany([
    { name: 'Arjun Sharma', email: 'customer@test.com', password: passwordHash, role: 'customer', phone: '9876543210' },
    { name: 'Priya Merchant', email: 'merchant1@test.com', password: passwordHash, role: 'merchant', phone: '9876543211' },
    { name: 'Raj Restaurant', email: 'merchant2@test.com', password: passwordHash, role: 'merchant', phone: '9876543212' },
  ]);
  console.log('Users created');

  // Hyderabad coordinates [lng, lat]
  const restaurants = await Restaurant.insertMany([
    {
      name: 'Paradise Biryani',
      owner: merchant1._id,
      description: 'Legendary Hyderabadi biryani since 1953. Authentic dum-cooked perfection.',
      cuisine: ['Indian'],
      location: { type: 'Point', coordinates: [78.4867, 17.3850] },
      address: { street: 'MG Road', city: 'Hyderabad', state: 'Telangana', zip: '500003' },
      avgRating: 4.6,
      totalReviews: 2340,
      deliveryFee: 40,
      minOrderAmount: 200,
      avgDeliveryTime: 35,
      hasDelivery: true,
      acceptsReservations: true,
      isOpen: true,
      tags: ['biryani', 'iconic', 'halal'],
      coverImage: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=600',
      operatingHours: {
        monday: { open: '11:00', close: '23:00' },
        tuesday: { open: '11:00', close: '23:00' },
        wednesday: { open: '11:00', close: '23:00' },
        thursday: { open: '11:00', close: '23:00' },
        friday: { open: '11:00', close: '23:30' },
        saturday: { open: '11:00', close: '23:30' },
        sunday: { open: '11:00', close: '23:00' },
      },
      upcomingEvents: [{
        title: 'Biryani Festival 2025',
        description: 'Annual biryani festival with 20+ varieties',
        date: new Date('2025-03-15'),
        price: 500,
        maxCapacity: 200,
      }],
    },
    {
      name: 'Meridian Kitchen',
      owner: merchant2._id,
      description: 'Modern continental cuisine with a Hyderabadi twist.',
      cuisine: ['Italian', 'American', 'Mediterranean'],
      location: { type: 'Point', coordinates: [78.4772, 17.4435] },
      address: { street: 'Banjara Hills Road No. 12', city: 'Hyderabad', state: 'Telangana', zip: '500034' },
      avgRating: 4.3,
      totalReviews: 890,
      deliveryFee: 60,
      minOrderAmount: 300,
      avgDeliveryTime: 40,
      hasDelivery: true,
      acceptsReservations: true,
      isOpen: true,
      tags: ['continental', 'romantic', 'fine-dining'],
      coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600',
    },
    {
      name: 'Chutneys Pure Veg',
      owner: merchant1._id,
      description: 'South Indian breakfast and tiffins done right.',
      cuisine: ['Indian'],
      location: { type: 'Point', coordinates: [78.4905, 17.4156] },
      address: { street: 'Himayat Nagar', city: 'Hyderabad', state: 'Telangana', zip: '500029' },
      avgRating: 4.5,
      totalReviews: 1560,
      deliveryFee: 25,
      minOrderAmount: 100,
      avgDeliveryTime: 25,
      hasDelivery: true,
      isOpen: true,
      tags: ['veg', 'breakfast', 'south-indian'],
      coverImage: 'https://images.unsplash.com/photo-1567336273898-ebbf9eb4c3b8?w=600',
    },
  ]);
  console.log('Restaurants created');

  // Menu items
  await MenuItem.insertMany([
    // Paradise Biryani
    { restaurant: restaurants[0]._id, name: 'Chicken Dum Biryani', price: 320, category: 'Main Course', isVeg: false, isPopular: true, description: 'Slow-cooked dum biryani with Hyderabadi spices', spiceLevel: 2, preparationTime: 20 },
    { restaurant: restaurants[0]._id, name: 'Mutton Biryani', price: 420, category: 'Main Course', isVeg: false, isPopular: true, description: 'Tender mutton with aromatic basmati', spiceLevel: 2, preparationTime: 25 },
    { restaurant: restaurants[0]._id, name: 'Veg Biryani', price: 240, category: 'Main Course', isVeg: true, description: 'Fresh vegetables with saffron rice', spiceLevel: 1, preparationTime: 20 },
    { restaurant: restaurants[0]._id, name: 'Mirchi Ka Salan', price: 80, category: 'Sides', isVeg: true, description: 'Classic Hyderabadi green chili curry' },
    { restaurant: restaurants[0]._id, name: 'Double Ka Meetha', price: 120, category: 'Desserts', isVeg: true, description: 'Bread pudding with rabri' },
    { restaurant: restaurants[0]._id, name: 'Irani Chai', price: 40, category: 'Beverages', isVeg: true },
    // Meridian Kitchen
    { restaurant: restaurants[1]._id, name: 'Margherita Pizza', price: 380, category: 'Main Course', isVeg: true, isPopular: true, description: 'Wood-fired with fresh mozzarella' },
    { restaurant: restaurants[1]._id, name: 'Grilled Chicken Pasta', price: 420, category: 'Main Course', isVeg: false, description: 'Penne in creamy white sauce' },
    { restaurant: restaurants[1]._id, name: 'Caesar Salad', price: 280, category: 'Salads', isVeg: true },
    { restaurant: restaurants[1]._id, name: 'Tiramisu', price: 220, category: 'Desserts', isVeg: true, isPopular: true },
    // Chutneys
    { restaurant: restaurants[2]._id, name: 'Masala Dosa', price: 120, category: 'Main Course', isVeg: true, isPopular: true, description: 'Crispy dosa with potato masala and chutneys' },
    { restaurant: restaurants[2]._id, name: 'Idli Sambar (4 pcs)', price: 80, category: 'Main Course', isVeg: true },
    { restaurant: restaurants[2]._id, name: 'Medu Vada', price: 70, category: 'Starters', isVeg: true },
    { restaurant: restaurants[2]._id, name: 'Filter Coffee', price: 50, category: 'Beverages', isVeg: true, isPopular: true },
    { restaurant: restaurants[2]._id, name: 'Rava Kesari', price: 90, category: 'Desserts', isVeg: true },
  ]);
  console.log('Menu items created');

  // Link restaurants to merchants
  await User.findByIdAndUpdate(merchant1._id, { restaurantId: restaurants[0]._id });
  await User.findByIdAndUpdate(merchant2._id, { restaurantId: restaurants[1]._id });

  console.log('\n✅ Seed complete!');
  console.log('Test credentials:');
  console.log('  Customer: customer@test.com / password123');
  console.log('  Merchant: merchant1@test.com / password123');
  console.log('  Merchant: merchant2@test.com / password123');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => { console.error(err); process.exit(1); });
