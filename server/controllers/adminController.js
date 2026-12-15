const User = require('../models/User');
const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const Compensation = require('../models/Compensation');
const FoundationContribution = require('../models/FoundationContribution');
const PlatformConfig = require('../models/PlatformConfig');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getCompensationRates } = require('../services/compensationService');

// GET /api/admin/dashboard
const getDashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();

  await FoodDonation.updateMany(
    { status: 'available', consumeBefore: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const [
    totalUsers,
    totalRestaurants,
    totalVolunteers,
    totalNgos,
    pendingVerifications,
    totalDonations,
    availableDonations,
    completedDeliveries,
    mealsRescuedAgg,
    compensationAgg,
    foundationAgg,
    donationsByCategory,
    donationsByStatus,
    deliveriesByStatus,
    rates
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'restaurant' }),
    User.countDocuments({ role: 'volunteer' }),
    User.countDocuments({ role: 'ngo' }),
    User.countDocuments({
      role: { $in: ['ngo', 'restaurant'] },
      verificationStatus: 'pending'
    }),
    FoodDonation.countDocuments(),
    FoodDonation.countDocuments({ status: 'available', consumeBefore: { $gt: now } }),
    Delivery.countDocuments({ status: 'Confirmed' }),
    FoodDonation.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, totalMeals: { $sum: '$mealsCount' } } }
    ]),
    Compensation.aggregate([
      {
        $group: {
          _id: '$paymentStatus',
          total: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      }
    ]),
    FoundationContribution.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    FoodDonation.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, meals: { $sum: '$mealsCount' } } },
      { $sort: { count: -1 } }
    ]),
    FoodDonation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Delivery.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    getCompensationRates()
  ]);

  const totalMealsRescued = mealsRescuedAgg[0]?.totalMeals || 0;
  const paidComp = compensationAgg.find((c) => c._id === 'paid')?.total || 0;
  const pendingComp = compensationAgg.find((c) => c._id === 'pending')?.total || 0;
  const totalVolunteerCompensation = Number((paidComp + pendingComp).toFixed(2));
  const totalFoundationContributions = foundationAgg[0]?.total || 0;

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalRestaurants,
      totalVolunteers,
      totalNgos,
      pendingVerifications,
      totalDonations,
      availableDonations,
      completedDeliveries,
      totalMealsRescued,
      totalVolunteerCompensation,
      paidCompensation: Number(paidComp.toFixed(2)),
      pendingCompensation: Number(pendingComp.toFixed(2)),
      totalFoundationContributions
    },
    charts: {
      donationsByCategory: donationsByCategory.map((item) => ({
        category: item._id,
        donations: item.count,
        meals: item.meals
      })),
      donationsByStatus: donationsByStatus.map((item) => ({
        status: item._id,
        count: item.count
      })),
      deliveriesByStatus: deliveriesByStatus.map((item) => ({
        status: item._id,
        count: item.count
      })),
      compensationSummary: [
        { name: 'Paid (Demo)', amount: Number(paidComp.toFixed(2)) },
        { name: 'Pending (Demo)', amount: Number(pendingComp.toFixed(2)) }
      ]
    },
    rates: {
      baseCompensation: rates.baseCompensation,
      perKmRate: rates.perKmRate
    }
  });
});

// GET /api/admin/users
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, verificationStatus } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (verificationStatus && verificationStatus !== 'all') {
    filter.verificationStatus = verificationStatus;
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: users.length,
    users
  });
});

// PUT /api/admin/users/:id/verify
const verifyUser = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.body;
  if (!['verified', 'rejected', 'pending'].includes(verificationStatus)) {
    throw new AppError('verificationStatus must be verified, rejected, or pending', 400);
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.role === 'admin') {
    throw new AppError('Cannot modify admin verification status', 400);
  }

  user.verificationStatus = verificationStatus;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User ${user.name} marked as ${verificationStatus}`,
    user
  });
});

// GET /api/admin/donations
const getAllDonations = asyncHandler(async (_req, res) => {
  const donations = await FoodDonation.find()
    .populate('restaurant', 'name organizationName email phone verificationStatus')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: donations.length,
    donations
  });
});

// GET /api/admin/deliveries
const getAllDeliveries = asyncHandler(async (_req, res) => {
  const deliveries = await Delivery.find()
    .populate({
      path: 'donation',
      populate: { path: 'restaurant', select: 'name organizationName' }
    })
    .populate('volunteer', 'name email phone')
    .populate('ngo', 'name organizationName email verificationStatus')
    .sort({ createdAt: -1 })
    .lean();

  const compensations = await Compensation.find().lean();
  const compMap = new Map(compensations.map((c) => [c.delivery.toString(), c]));

  const enriched = deliveries.map((d) => ({
    ...d,
    compensationRecord: compMap.get(d._id.toString()) || null
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    deliveries: enriched
  });
});

// GET /api/admin/compensation
const getAllCompensations = asyncHandler(async (_req, res) => {
  const compensations = await Compensation.find()
    .populate('volunteer', 'name email phone')
    .populate({
      path: 'delivery',
      populate: [
        { path: 'donation', select: 'foodName mealsCount' },
        { path: 'ngo', select: 'name organizationName' }
      ]
    })
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: compensations.length,
    compensations
  });
});

// PUT /api/admin/compensation/:id/pay
const markCompensationPaid = asyncHandler(async (req, res) => {
  const compensation = await Compensation.findById(req.params.id);
  if (!compensation) {
    throw new AppError('Compensation record not found', 404);
  }

  if (compensation.paymentStatus === 'paid') {
    throw new AppError('Demo compensation record is already marked as paid', 400);
  }

  compensation.paymentStatus = 'paid';
  compensation.paidAt = new Date();
  await compensation.save();

  res.status(200).json({
    success: true,
    message: 'Demo compensation record marked as paid (simulated)',
    compensation
  });
});

// GET /api/admin/config
const getConfig = asyncHandler(async (_req, res) => {
  const config = await getCompensationRates();
  res.status(200).json({
    success: true,
    config: {
      baseCompensation: config.baseCompensation,
      perKmRate: config.perKmRate,
      updatedAt: config.updatedAt
    }
  });
});

// PUT /api/admin/config
const updateConfig = asyncHandler(async (req, res) => {
  const { baseCompensation, perKmRate } = req.body;

  const parsedBase = Number(baseCompensation);
  const parsedRate = Number(perKmRate);

  if (Number.isNaN(parsedBase) || parsedBase < 0 || Number.isNaN(parsedRate) || parsedRate < 0) {
    throw new AppError('Base compensation and per-km rate must be non-negative numbers', 400);
  }

  const config = await PlatformConfig.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        baseCompensation: parsedBase,
        perKmRate: parsedRate,
        updatedBy: req.user._id
      }
    },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Compensation rates updated successfully',
    config: {
      baseCompensation: config.baseCompensation,
      perKmRate: config.perKmRate,
      updatedAt: config.updatedAt
    }
  });
});

module.exports = {
  getDashboardStats,
  getAllUsers,
  verifyUser,
  getAllDonations,
  getAllDeliveries,
  getAllCompensations,
  markCompensationPaid,
  getConfig,
  updateConfig
};
