const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createOrder, getMyOrders, getOrder, updateStatus, getRestaurantOrders, getRestaurantStats } = require('../controllers/orderController');

router.post('/', protect, authorize('customer'), createOrder);
router.get('/my', protect, getMyOrders);
router.get('/restaurant/all', protect, authorize('merchant', 'admin'), getRestaurantOrders);
router.get('/restaurant/stats', protect, authorize('merchant', 'admin'), getRestaurantStats);
router.get('/:id', protect, getOrder);
router.patch('/:id/status', protect, authorize('merchant', 'courier', 'admin'), updateStatus);

module.exports = router;
