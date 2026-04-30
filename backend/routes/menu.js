const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createItem, updateItem, deleteItem, toggleAvailability } = require('../controllers/menuController');

router.post('/', protect, authorize('merchant', 'admin'), createItem);
router.put('/:id', protect, authorize('merchant', 'admin'), updateItem);
router.delete('/:id', protect, authorize('merchant', 'admin'), deleteItem);
router.patch('/:id/toggle', protect, authorize('merchant', 'admin'), toggleAvailability);

module.exports = router;
