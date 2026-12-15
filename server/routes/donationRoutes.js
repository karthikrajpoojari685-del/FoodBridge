const express = require('express');
const {
  createDonation,
  getDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation
} = require('../controllers/donationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getDonations);
router.get('/mine', protect, authorize('restaurant'), getMyDonations);
router.get('/:id', getDonationById);
router.post('/', protect, authorize('restaurant'), upload.single('imageFile'), createDonation);
router.put('/:id', protect, authorize('restaurant'), upload.single('imageFile'), updateDonation);
router.delete('/:id', protect, authorize('restaurant'), deleteDonation);

module.exports = router;
