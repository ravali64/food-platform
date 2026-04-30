const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');

/**
 * Calculate order totals from cart items
 */
const calculateTotals = async (items, restaurantId) => {
  const restaurant = await Restaurant.findById(restaurantId);
  let subtotal = 0;

  const enrichedItems = await Promise.all(items.map(async (item) => {
    const menuItem = await MenuItem.findById(item.menuItemId);
    if (!menuItem) throw new Error(`Menu item ${item.menuItemId} not found.`);
    if (!menuItem.isAvailable) throw new Error(`${menuItem.name} is currently unavailable.`);

    const addonTotal = (item.addons || []).reduce((sum, a) => sum + (a.price || 0), 0);
    const subtotalItem = (menuItem.price + addonTotal) * item.quantity;
    subtotal += subtotalItem;

    return {
      menuItem: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: item.quantity,
      addons: item.addons || [],
      subtotal: subtotalItem,
    };
  }));

  const deliveryFee = restaurant.deliveryFee || 0;
  const taxes = Math.round(subtotal * 0.05); // 5% GST mock
  const total = subtotal + deliveryFee + taxes;

  return { enrichedItems, subtotal, deliveryFee, taxes, total, restaurant };
};

// @route  POST /api/orders
// @access Private (customer)
exports.createOrder = async (req, res, next) => {
  try {
    const { restaurantId, items, type = 'delivery', deliveryAddress, reservation, event, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Order must have at least one item.' });
    }

    const { enrichedItems, subtotal, deliveryFee, taxes, total, restaurant } = await calculateTotals(items, restaurantId);

    if (subtotal < restaurant.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ₹${restaurant.minOrderAmount}.`,
      });
    }

    const order = await Order.create({
      customer: req.user.id,
      restaurant: restaurantId,
      type,
      items: enrichedItems,
      subtotal,
      deliveryFee: type === 'delivery' ? deliveryFee : 0,
      taxes,
      total,
      deliveryAddress,
      reservation,
      event,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PAID',
      statusHistory: [{ status: 'PENDING', note: 'Order placed by customer' }],
      estimatedDelivery: new Date(Date.now() + (restaurant.avgDeliveryTime || 30) * 60000),
    });

    // Increment restaurant order count
    await Restaurant.findByIdAndUpdate(restaurantId, { $inc: { totalOrders: 1 } });

    const populated = await order.populate([
      { path: 'restaurant', select: 'name address coverImage' },
      { path: 'customer', select: 'name phone email' },
    ]);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`restaurant_${restaurantId}`).emit('ORDER_CREATED', { order: populated });
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/orders/my
// @access Private (customer)
exports.getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, total] = await Promise.all([
      Order.find({ customer: req.user.id })
        .populate('restaurant', 'name coverImage address')
        .sort({ createdAt: -1 })
        .skip(skip).limit(parseInt(limit)),
      Order.countDocuments({ customer: req.user.id }),
    ]);

    res.json({ success: true, data: orders, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/orders/:id
// @access Private
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant', 'name address coverImage phone')
      .populate('customer', 'name phone email')
      .populate('courier', 'name phone');

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Only customer, restaurant owner, or admin can view
    const isCustomer = order.customer._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isCustomer && !isAdmin) {
      // Check if merchant owns restaurant
      if (req.user.role !== 'merchant') {
        return res.status(403).json({ success: false, message: 'Not authorized.' });
      }
    }

    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route  PATCH /api/orders/:id/status
// @access Private (merchant, courier, admin)
exports.updateStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ['ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    order.status = status;
    order.statusHistory.push({ status, note: note || `Status updated to ${status}`, timestamp: new Date() });

    if (status === 'DELIVERED') {
      order.deliveredAt = new Date();
      order.paymentStatus = order.paymentMethod === 'COD' ? 'PAID' : order.paymentStatus;
    }

    await order.save();

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order._id}`).emit('ORDER_UPDATED', { orderId: order._id, status, statusHistory: order.statusHistory });
      io.to(`customer_${order.customer}`).emit('ORDER_UPDATED', { orderId: order._id, status });
    }

    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/orders/restaurant/all
// @access Private (merchant)
exports.getRestaurantOrders = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

    const { status, page = 1, limit = 20 } = req.query;
    const query = { restaurant: restaurant._id };
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customer', 'name phone email')
        .sort({ createdAt: -1 })
        .skip(skip).limit(parseInt(limit)),
      Order.countDocuments(query),
    ]);

    res.json({ success: true, data: orders, total });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/orders/restaurant/stats
// @access Private (merchant)
exports.getRestaurantStats = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

    const now = new Date();
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayStats, monthStats, allTime] = await Promise.all([
      Order.aggregate([
        { $match: { restaurant: restaurant._id, createdAt: { $gte: startOfDay }, status: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { restaurant: restaurant._id, createdAt: { $gte: startOfMonth }, status: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { restaurant: restaurant._id, status: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      ]),
    ]);

    // Revenue by day for last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const dailyRevenue = await Order.aggregate([
      { $match: { restaurant: restaurant._id, createdAt: { $gte: sevenDaysAgo }, status: { $ne: 'CANCELLED' } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        today: todayStats[0] || { revenue: 0, orders: 0 },
        thisMonth: monthStats[0] || { revenue: 0, orders: 0 },
        allTime: allTime[0] || { revenue: 0, orders: 0 },
        dailyRevenue,
        restaurantRating: restaurant.avgRating,
        totalReviews: restaurant.totalReviews,
      },
    });
  } catch (err) {
    next(err);
  }
};
