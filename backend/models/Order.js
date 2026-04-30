const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true,
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true,
  },
  courier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },

  // Order type
  type: {
    type: String,
    enum: ['delivery', 'reservation', 'event'],
    default: 'delivery',
  },

  // Cart items
  items: [{
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
    name: String, // snapshot at order time
    price: Number,
    quantity: { type: Number, min: 1 },
    addons: [{
      name: String,
      option: String,
      price: Number,
    }],
    subtotal: Number,
  }],

  // Pricing
  subtotal: { type: Number, required: true },
  deliveryFee: { type: Number, default: 0 },
  taxes: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },

  // Delivery address (snapshot)
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zip: String,
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: [Number],
    },
  },

  // Reservation details (for type='reservation')
  reservation: {
    date: Date,
    time: String,
    guests: Number,
    specialRequests: String,
    tableNumber: Number,
  },

  // Event booking (for type='event')
  event: {
    eventId: mongoose.Schema.Types.ObjectId,
    title: String,
    date: Date,
    seats: Number,
  },

  // Order status lifecycle
  status: {
    type: String,
    enum: ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED'],
    default: 'PENDING',
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
  }],

  // Payment
  paymentMethod: {
    type: String,
    enum: ['COD', 'CARD', 'UPI', 'WALLET'],
    default: 'COD',
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
  },
  transactionId: String,

  // Courier live location (updated via socket)
  courierLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number],
    updatedAt: Date,
  },

  estimatedDelivery: Date,
  deliveredAt: Date,
  specialInstructions: { type: String, maxlength: 500 },
  rating: { type: Number, min: 1, max: 5 },
  hasReview: { type: Boolean, default: false },
}, { timestamps: true });

// Auto-generate order number before validation
OrderSchema.pre('validate', function (next) {
  if (!this.orderNumber) {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.orderNumber = `FP-${ts}-${rand}`;
  }
  next();
});

OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ restaurant: 1, status: 1 });
OrderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', OrderSchema);
