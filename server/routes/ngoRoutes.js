const express = require('express');
const {
  getVerifiedNgos,
  getNgoProfile,
  updateNgoProfile,
  createFoodRequest,
  getMyFoodRequests,
  updateFoodRequestStatus,
  getNgoDonationsOverview
} = require('../controllers/ngoController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/verified', protect, getVerifiedNgos);
router.get('/profile', protect, authorize('ngo'), getNgoProfile);
router.put('/profile', protect, authorize('ngo'), updateNgoProfile);
router.post('/requests', protect, authorize('ngo'), createFoodRequest);
router.get('/requests', protect, authorize('ngo'), getMyFoodRequests);
router.put('/requests/:id', protect, authorize('ngo'), updateFoodRequestStatus);
router.get('/donations', protect, authorize('ngo'), getNgoDonationsOverview);

module.exports = router;
