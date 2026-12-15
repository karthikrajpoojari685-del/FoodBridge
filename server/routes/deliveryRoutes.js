const express = require('express');
const {
  acceptDonation,
  getMyDeliveries,
  updateDeliveryStatus,
  confirmDelivery,
  getRates
} = require('../controllers/deliveryController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/rates', protect, getRates);
router.post('/accept/:donationId', protect, authorize('volunteer'), acceptDonation);
router.get('/my-deliveries', protect, authorize('volunteer'), getMyDeliveries);
router.put('/:id/status', protect, authorize('volunteer'), updateDeliveryStatus);
router.post('/:id/confirm', protect, authorize('ngo'), confirmDelivery);

module.exports = router;
