const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
  },

  // Ratings (1-5)
  overallRating: { type: Number, required: true, min: 1, max: 5 },
  foodRating: { type: Number, min: 1, max: 5 },
  serviceRating: { type: Number, min: 1, max: 5 },
  deliveryRating: { type: Number, min: 1, max: 5 },

  title: { type: String, maxlength: 100 },
  body: { type: String, required: true, maxlength: 2000 },
  images: [{ type: String }], // URLs

  // Gamification
  pointsEarned: { type: Number, default: 0 },
  wordCount: { type: Number, default: 0 },
  keywordsFound: [{ type: String }],
  hasMedia: { type: Boolean, default: false },

  // AI-assisted tags
  sentimentScore: { type: Number, default: 0 }, // -1 to 1
  autoTags: [{ type: String }],

  // Merchant response
  merchantResponse: {
    text: String,
    respondedAt: Date,
  },

  isVerifiedPurchase: { type: Boolean, default: true },
  isVisible: { type: Boolean, default: true },
  helpfulVotes: { type: Number, default: 0 },
}, { timestamps: true });

// One review per order
ReviewSchema.index({ order: 1 }, { unique: true });
ReviewSchema.index({ restaurant: 1, createdAt: -1 });
ReviewSchema.index({ customer: 1 });

module.exports = mongoose.model('Review', ReviewSchema);
