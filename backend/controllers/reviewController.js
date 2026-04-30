const Review = require('../models/Review');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');

/**
 * Gamified point calculation engine
 */
const calculateReviewPoints = (body, images = []) => {
  const words = body.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  let points = 0;

  // Word count scoring
  if (wordCount >= 10) points += 5;
  if (wordCount >= 30) points += 10;
  if (wordCount >= 60) points += 15;
  if (wordCount >= 100) points += 20;

  // Media bonus
  const hasMedia = images.length > 0;
  if (hasMedia) points += 15;

  // Keyword detection (simulated NLP)
  const POSITIVE_KEYWORDS = ['delicious', 'amazing', 'excellent', 'fresh', 'tasty', 'hot', 'crispy',
    'flavorful', 'authentic', 'prompt', 'quick', 'clean', 'recommended', 'loved'];
  const NEGATIVE_KEYWORDS = ['cold', 'late', 'spicy', 'oily', 'salty', 'bland', 'disappointing',
    'rude', 'slow', 'poor', 'bad', 'worst'];
  const DETAILED_KEYWORDS = ['packaging', 'portion', 'value', 'ambiance', 'staff', 'hygiene',
    'presentation', 'aroma', 'texture', 'temperature'];

  const bodyLower = body.toLowerCase();
  const foundKeywords = [];

  [...POSITIVE_KEYWORDS, ...NEGATIVE_KEYWORDS, ...DETAILED_KEYWORDS].forEach((kw) => {
    if (bodyLower.includes(kw)) {
      foundKeywords.push(kw);
      points += 2;
    }
  });

  // Sentiment score (simple heuristic)
  const posCount = POSITIVE_KEYWORDS.filter((k) => bodyLower.includes(k)).length;
  const negCount = NEGATIVE_KEYWORDS.filter((k) => bodyLower.includes(k)).length;
  const sentimentScore = posCount - negCount > 0 ? Math.min(1, (posCount - negCount) / 5) :
    Math.max(-1, (posCount - negCount) / 5);

  // Auto tags
  const autoTags = [];
  if (bodyLower.includes('delivery') || bodyLower.includes('arrived')) autoTags.push('delivery');
  if (bodyLower.includes('taste') || bodyLower.includes('flavor')) autoTags.push('taste');
  if (bodyLower.includes('portion') || bodyLower.includes('quantity')) autoTags.push('portion');
  if (bodyLower.includes('staff') || bodyLower.includes('service')) autoTags.push('service');
  if (bodyLower.includes('price') || bodyLower.includes('value')) autoTags.push('value');

  return { points, wordCount, hasMedia, keywordsFound: foundKeywords, sentimentScore, autoTags };
};

/**
 * Suggest keywords to user (AI-assisted prompt)
 */
exports.getSuggestions = async (req, res, next) => {
  try {
    const { restaurantId } = req.params;
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

    const suggestions = {
      prompts: [
        `What did you love most about ${restaurant.name}'s food?`,
        'How was the delivery experience?',
        'Was the food fresh and hot when it arrived?',
        'Would you recommend this restaurant to a friend?',
        'How were the portion sizes and value for money?',
      ],
      keywords: ['packaging', 'portion size', 'delivery time', 'taste', 'freshness', 'value', 'presentation'],
      tipForPoints: 'Write 60+ words and add a photo to earn maximum points!',
      pointsBreakdown: {
        '10+ words': 5,
        '30+ words': 10,
        '60+ words': 15,
        '100+ words': 20,
        'Adding photo': 15,
        'Per keyword used': 2,
      },
    };

    res.json({ success: true, data: suggestions });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/reviews
// @access Private (customer)
exports.createReview = async (req, res, next) => {
  try {
    const { orderId, overallRating, foodRating, serviceRating, deliveryRating, title, body, images } = req.body;

    // Verify order exists and belongs to user
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not your order.' });
    }
    if (order.status !== 'DELIVERED') {
      return res.status(400).json({ success: false, message: 'Can only review delivered orders.' });
    }
    if (order.hasReview) {
      return res.status(400).json({ success: false, message: 'Already reviewed this order.' });
    }

    // Calculate gamification metrics
    const { points, wordCount, hasMedia, keywordsFound, sentimentScore, autoTags } = calculateReviewPoints(body, images || []);

    const review = await Review.create({
      customer: req.user.id,
      restaurant: order.restaurant,
      order: orderId,
      overallRating,
      foodRating,
      serviceRating,
      deliveryRating,
      title,
      body,
      images: images || [],
      pointsEarned: points,
      wordCount,
      hasMedia,
      keywordsFound,
      sentimentScore,
      autoTags,
    });

    // Mark order as reviewed
    await Order.findByIdAndUpdate(orderId, { hasReview: true, rating: overallRating });

    // Award points to user and update badge
    const user = await User.findById(req.user.id);
    user.reviewPoints += points;
    user.updateBadge();
    await user.save();

    // Recalculate restaurant average rating
    const reviews = await Review.find({ restaurant: order.restaurant, isVisible: true });
    const avgRating = reviews.reduce((sum, r) => sum + r.overallRating, 0) / reviews.length;
    await Restaurant.findByIdAndUpdate(order.restaurant, {
      avgRating: Math.round(avgRating * 10) / 10,
      totalReviews: reviews.length,
    });

    res.status(201).json({
      success: true,
      data: review,
      gamification: {
        pointsEarned: points,
        totalPoints: user.reviewPoints,
        badge: user.reviewBadge,
        message: `You earned ${points} points! Badge: ${user.reviewBadge}`,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/reviews/restaurant/:id
// @access Public
exports.getRestaurantReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [reviews, total] = await Promise.all([
      Review.find({ restaurant: req.params.id, isVisible: true })
        .populate('customer', 'name avatar reviewBadge')
        .sort({ createdAt: -1 })
        .skip(skip).limit(parseInt(limit)),
      Review.countDocuments({ restaurant: req.params.id, isVisible: true }),
    ]);

    res.json({ success: true, data: reviews, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/reviews/:id/merchant-response
// @access Private (merchant)
exports.merchantResponse = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate('restaurant');
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });

    if (review.restaurant.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    review.merchantResponse = { text: req.body.text, respondedAt: new Date() };
    await review.save();

    res.json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};
