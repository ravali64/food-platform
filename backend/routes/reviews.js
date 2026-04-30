const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createReview, getRestaurantReviews, getSuggestions, merchantResponse } = require('../controllers/reviewController');

router.post('/', protect, authorize('customer'), createReview);
router.get('/restaurant/:id', getRestaurantReviews);
router.get('/suggestions/:restaurantId', getSuggestions);
router.post('/:id/merchant-response', protect, authorize('merchant'), merchantResponse);

module.exports = router;
