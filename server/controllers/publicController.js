const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const FoundationContribution = require('../models/FoundationContribution');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/public/stats
const getPublicStats = asyncHandler(async (_req, res) => {
  const now = new Date();

  await FoodDonation.updateMany(
    { status: 'available', consumeBefore: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const [
    totalDonations,
    availableDonations,
    completedDeliveries,
    mealsRescuedAgg,
    verifiedNgos,
    activeVolunteers,
    partnerRestaurants,
    foundationAgg
  ] = await Promise.all([
    FoodDonation.countDocuments(),
    FoodDonation.countDocuments({ status: 'available', consumeBefore: { $gt: now } }),
    Delivery.countDocuments({ status: 'Confirmed' }),
    FoodDonation.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, totalMeals: { $sum: '$mealsCount' } } }
    ]),
    User.countDocuments({ role: 'ngo', verificationStatus: 'verified' }),
    User.countDocuments({ role: 'volunteer' }),
    User.countDocuments({ role: 'restaurant' }),
    FoundationContribution.aggregate([
      { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
    ])
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalDonations,
      availableDonations,
      completedDeliveries,
      totalMealsRescued: mealsRescuedAgg[0]?.totalMeals || 0,
      verifiedNgos,
      activeVolunteers,
      partnerRestaurants,
      totalContributions: foundationAgg[0]?.totalAmount || 0
    }
  });
});

module.exports = { getPublicStats };
