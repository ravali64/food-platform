const MenuItem = require('../models/MenuItem');
const Restaurant = require('../models/Restaurant');

// @route  POST /api/menu
// @access Private (merchant)
exports.createItem = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return res.status(404).json({ success: false, message: 'No restaurant found for this merchant.' });

    req.body.restaurant = restaurant._id;
    const item = await MenuItem.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/menu/:id
// @access Private (merchant)
exports.updateItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id).populate('restaurant');
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });

    if (item.restaurant.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const updated = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/menu/:id
// @access Private (merchant)
exports.deleteItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id).populate('restaurant');
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });

    if (item.restaurant.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await item.deleteOne();
    res.json({ success: true, message: 'Item deleted.' });
  } catch (err) {
    next(err);
  }
};

// @route  PATCH /api/menu/:id/toggle
// @access Private (merchant)
exports.toggleAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    item.isAvailable = !item.isAvailable;
    await item.save();
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};
