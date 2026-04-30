const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');

// @route  GET /api/restaurants/nearby
// @desc   Find restaurants near coordinates using $geoNear (2dsphere)
// @access Public
exports.getNearby = async (req, res, next) => {
  try {
    const {
      lat, lng,
      maxDistance = 10000, // 10 km default
      cuisine,
      minRating,
      page = 1,
      limit = 10,
    } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'lat and lng query params are required.' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build $geoNear aggregation pipeline
    const geoNearStage = {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        distanceField: 'distance', // adds 'distance' field in meters
        maxDistance: parseInt(maxDistance),
        spherical: true,
        query: { isActive: true, isOpen: true },
      },
    };

    const pipeline = [geoNearStage];

    // Optional cuisine filter
    if (cuisine) {
      pipeline.push({ $match: { cuisine: { $in: cuisine.split(',') } } });
    }

    // Optional rating filter
    if (minRating) {
      pipeline.push({ $match: { avgRating: { $gte: parseFloat(minRating) } } });
    }

    // Sort by distance, then rating
    pipeline.push({ $sort: { distance: 1, avgRating: -1 } });

    // Count total for pagination
    const countPipeline = [...pipeline, { $count: 'total' }];
    const countResult = await Restaurant.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Paginate
    pipeline.push({ $skip: skip }, { $limit: parseInt(limit) });

    // Project useful fields + convert distance to km
    pipeline.push({
      $project: {
        name: 1, cuisine: 1, coverImage: 1, images: 1, description: 1,
        avgRating: 1, totalReviews: 1, isOpen: 1, deliveryFee: 1,
        minOrderAmount: 1, avgDeliveryTime: 1, hasDelivery: 1,
        acceptsReservations: 1, address: 1, tags: 1, upcomingEvents: 1,
        location: 1,
        distanceKm: { $round: [{ $divide: ['$distance', 1000] }, 1] },
      },
    });

    const restaurants = await Restaurant.aggregate(pipeline);

    res.json({
      success: true,
      count: restaurants.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: restaurants,
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/restaurants
// @desc   Get all restaurants (no geo filter)
// @access Public
exports.getAll = async (req, res, next) => {
  try {
    const { cuisine, minRating, search, page = 1, limit = 10 } = req.query;
    const query = { isActive: true };

    if (cuisine) query.cuisine = { $in: cuisine.split(',') };
    if (minRating) query.avgRating = { $gte: parseFloat(minRating) };
    if (search) query.$text = { $search: search };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Restaurant.countDocuments(query);
    const restaurants = await Restaurant.find(query)
      .skip(skip).limit(parseInt(limit))
      .sort({ avgRating: -1 })
      .select('-__v');

    res.json({
      success: true, count: restaurants.length, total,
      page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
      data: restaurants,
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/restaurants/:id
// @access Public
exports.getOne = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('owner', 'name email');
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/restaurants
// @access Private (merchant, admin)
exports.create = async (req, res, next) => {
  try {
    req.body.owner = req.user.id;
    const restaurant = await Restaurant.create(req.body);

    // Link restaurant to merchant user
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user.id, { restaurantId: restaurant._id });

    res.status(201).json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/restaurants/:id
// @access Private (owner merchant or admin)
exports.update = async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

    // Only owner or admin
    if (restaurant.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/restaurants/:id/menu
// @access Public
exports.getMenu = async (req, res, next) => {
  try {
    const items = await MenuItem.find({ restaurant: req.params.id, isAvailable: true }).sort({ category: 1 });

    // Group by category
    const grouped = items.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});

    res.json({ success: true, data: grouped, allItems: items });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/restaurants/merchant/mine
// @access Private (merchant)
exports.getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return res.status(404).json({ success: false, message: 'No restaurant found.' });
    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};
