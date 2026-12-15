const express = require('express');
const {
  getDashboardStats,
  getAllUsers,
  verifyUser,
  getAllDonations,
  getAllDeliveries,
  getAllCompensations,
  markCompensationPaid,
  getConfig,
  updateConfig
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/verify', verifyUser);
router.get('/donations', getAllDonations);
router.get('/deliveries', getAllDeliveries);
router.get('/compensation', getAllCompensations);
router.put('/compensation/:id/pay', markCompensationPaid);
router.get('/config', getConfig);
router.put('/config', updateConfig);

module.exports = router;
