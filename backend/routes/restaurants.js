const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getNearby, getAll, getOne, create, update, getMenu, getMyRestaurant } = require('../controllers/restaurantController');

router.get('/nearby', getNearby);
router.get('/merchant/mine', protect, authorize('merchant', 'admin'), getMyRestaurant);
router.get('/', getAll);
router.get('/:id', getOne);
router.get('/:id/menu', getMenu);
router.post('/', protect, authorize('merchant', 'admin'), create);
router.put('/:id', protect, authorize('merchant', 'admin'), update);

module.exports = router;
