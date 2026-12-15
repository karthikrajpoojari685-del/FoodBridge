const User = require('../models/User');
const FoodRequest = require('../models/FoodRequest');
const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/ngos/verified (for volunteers/restaurants/public selection)
const getVerifiedNgos = asyncHandler(async (_req, res) => {
  const ngos = await User.find({
    role: 'ngo',
    verificationStatus: 'verified'
  })
    .select('name organizationName phone address verificationStatus')
    .lean();

  const ngoIds = ngos.map((n) => n._id);
  const openRequests = await FoodRequest.find({
    ngo: { $in: ngoIds },
    status: 'open'
  })
    .sort({ createdAt: -1 })
    .lean();

  const requestMap = new Map();
  openRequests.forEach((reqItem) => {
    const key = reqItem.ngo.toString();
    if (!requestMap.has(key)) requestMap.set(key, []);
    requestMap.get(key).push(reqItem);
  });

  const enrichedNgos = ngos.map((ngo) => ({
    ...ngo,
    openRequests: requestMap.get(ngo._id.toString()) || []
  }));

  res.status(200).json({
    success: true,
    count: enrichedNgos.length,
    ngos: enrichedNgos
  });
});

// GET /api/ngos/profile
const getNgoProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    profile: req.user
  });
});

// PUT /api/ngos/profile
const updateNgoProfile = asyncHandler(async (req, res) => {
  const { name, organizationName, phone, address } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('NGO profile not found', 404);
  }

  if (name !== undefined) user.name = name;
  if (organizationName !== undefined) user.organizationName = organizationName;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Organization profile updated successfully',
    profile: user
  });
});

// POST /api/ngos/requests
const createFoodRequest = asyncHandler(async (req, res) => {
  const { foodCategory, requiredMeals, description } = req.body;

  if (!foodCategory || !requiredMeals || !description) {
    throw new AppError('Food category, required meals, and description are required', 400);
  }

  const foodRequest = await FoodRequest.create({
    ngo: req.user._id,
    foodCategory,
    requiredMeals: Number(requiredMeals),
    description,
    status: 'open'
  });

  res.status(201).json({
    success: true,
    message: 'Food request submitted successfully',
    foodRequest
  });
});

// GET /api/ngos/requests
const getMyFoodRequests = asyncHandler(async (req, res) => {
  const requests = await FoodRequest.find({ ngo: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: requests.length,
    requests
  });
});

// PUT /api/ngos/requests/:id
const updateFoodRequestStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const foodRequest = await FoodRequest.findById(req.params.id);

  if (!foodRequest) {
    throw new AppError('Food request not found', 404);
  }
  if (foodRequest.ngo.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to update this food request', 403);
  }
  if (!['open', 'fulfilled', 'closed'].includes(status)) {
    throw new AppError('Invalid status value', 400);
  }

  foodRequest.status = status;
  await foodRequest.save();

  res.status(200).json({
    success: true,
    message: 'Food request updated',
    foodRequest
  });
});

// GET /api/ngos/donations
const getNgoDonationsOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  await FoodDonation.updateMany(
    { status: 'available', consumeBefore: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const [availableDonations, deliveries] = await Promise.all([
    FoodDonation.find({ status: 'available', consumeBefore: { $gt: now } })
      .populate('restaurant', 'name organizationName phone address verificationStatus')
      .sort({ createdAt: -1 }),
    Delivery.find({ ngo: req.user._id })
      .populate({
        path: 'donation',
        populate: { path: 'restaurant', select: 'name organizationName phone address' }
      })
      .populate('volunteer', 'name phone')
      .sort({ createdAt: -1 })
  ]);

  const incomingDeliveries = deliveries.filter((d) =>
    ['Assigned', 'Picked Up', 'Delivered'].includes(d.status)
  );
  const donationHistory = deliveries.filter((d) =>
    ['Confirmed', 'Cancelled'].includes(d.status)
  );

  res.status(200).json({
    success: true,
    availableDonations,
    incomingDeliveries,
    donationHistory
  });
});

module.exports = {
  getVerifiedNgos,
  getNgoProfile,
  updateNgoProfile,
  createFoodRequest,
  getMyFoodRequests,
  updateFoodRequestStatus,
  getNgoDonationsOverview
};
