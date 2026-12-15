const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const validateDonationDates = (preparationTime, consumeBefore) => {
  const prepDate = new Date(preparationTime);
  const consumeDate = new Date(consumeBefore);
  const now = new Date();

  if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
    throw new AppError('Preparation time and consume-before time must be valid dates', 400);
  }

  if (consumeDate <= prepDate) {
    throw new AppError('Consume-before timestamp must be after preparation timestamp', 400);
  }

  if (consumeDate <= now) {
    throw new AppError('Only safe, unexpired food donations are allowed (consume-before must be in the future)', 400);
  }

  return { prepDate, consumeDate };
};

// POST /api/donations
const createDonation = asyncHandler(async (req, res) => {
  if (req.user.verificationStatus === 'rejected') {
    throw new AppError('Your restaurant account has been rejected and cannot post donations', 403);
  }

  const {
    foodName,
    description,
    category,
    quantity,
    mealsCount,
    foodType,
    image,
    pickupAddress,
    availablePickupTime,
    preparationTime,
    consumeBefore
  } = req.body;

  if (
    !foodName ||
    !description ||
    !category ||
    !quantity ||
    !mealsCount ||
    !foodType ||
    !pickupAddress ||
    !availablePickupTime ||
    !preparationTime ||
    !consumeBefore
  ) {
    throw new AppError('All required food donation fields must be provided', 400);
  }

  const { prepDate, consumeDate } = validateDonationDates(preparationTime, consumeBefore);

  const imagePath = req.file ? `/uploads/${req.file.filename}` : (image || '');

  const donation = await FoodDonation.create({
    restaurant: req.user._id,
    foodName,
    description,
    category,
    quantity,
    mealsCount: Number(mealsCount),
    foodType,
    image: imagePath,
    pickupAddress,
    availablePickupTime,
    preparationTime: prepDate,
    consumeBefore: consumeDate,
    status: 'available'
  });

  await donation.populate('restaurant', 'name organizationName phone address verificationStatus');

  res.status(201).json({
    success: true,
    message: 'Food donation created successfully',
    donation
  });
});

// GET /api/donations
const getDonations = asyncHandler(async (req, res) => {
  const { status, category, foodType, search, limit, includeExpired } = req.query;
  const now = new Date();

  // Auto-mark expired available donations so DB status stays accurate
  await FoodDonation.updateMany(
    { status: 'available', consumeBefore: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const filter = {};

  if (status) {
    filter.status = status;
  } else if (includeExpired !== 'true') {
    filter.status = 'available';
    filter.consumeBefore = { $gt: now };
  }

  if (filter.status === 'available') {
    filter.consumeBefore = { $gt: now };
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (foodType && ['veg', 'non-veg'].includes(foodType)) {
    filter.foodType = foodType;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { foodName: regex },
      { description: regex },
      { pickupAddress: regex },
      { category: regex }
    ];
  }

  let query = FoodDonation.find(filter)
    .populate('restaurant', 'name organizationName phone address verificationStatus')
    .sort({ createdAt: -1 });

  if (limit && Number(limit) > 0) {
    query = query.limit(Number(limit));
  }

  const donations = await query;

  res.status(200).json({
    success: true,
    count: donations.length,
    donations
  });
});

// GET /api/donations/mine
const getMyDonations = asyncHandler(async (req, res) => {
  const now = new Date();
  await FoodDonation.updateMany(
    { restaurant: req.user._id, status: 'available', consumeBefore: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const donations = await FoodDonation.find({ restaurant: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  const donationIds = donations.map((d) => d._id);
  const deliveries = await Delivery.find({
    donation: { $in: donationIds },
    status: { $ne: 'Cancelled' }
  })
    .populate('volunteer', 'name phone')
    .populate('ngo', 'name organizationName address')
    .lean();

  const deliveryMap = new Map(deliveries.map((del) => [del.donation.toString(), del]));
  const enriched = donations.map((d) => ({
    ...d,
    delivery: deliveryMap.get(d._id.toString()) || null
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    donations: enriched
  });
});

// GET /api/donations/:id
const getDonationById = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id).populate(
    'restaurant',
    'name organizationName phone address verificationStatus'
  );

  if (!donation) {
    throw new AppError('Food donation not found', 404);
  }

  if (donation.status === 'available' && donation.consumeBefore <= new Date()) {
    donation.status = 'expired';
    await donation.save();
  }

  const delivery = await Delivery.findOne({
    donation: donation._id,
    status: { $ne: 'Cancelled' }
  })
    .populate('volunteer', 'name phone')
    .populate('ngo', 'name organizationName address');

  res.status(200).json({
    success: true,
    donation,
    delivery
  });
});

// PUT /api/donations/:id
const updateDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id);

  if (!donation) {
    throw new AppError('Food donation not found', 404);
  }

  if (donation.restaurant.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to edit this donation', 403);
  }

  if (donation.status !== 'available') {
    throw new AppError('Only available (unassigned) donations can be edited', 400);
  }

  const updatableFields = [
    'foodName',
    'description',
    'category',
    'quantity',
    'mealsCount',
    'foodType',
    'image',
    'pickupAddress',
    'availablePickupTime',
    'preparationTime',
    'consumeBefore'
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      donation[field] = field === 'mealsCount' ? Number(req.body[field]) : req.body[field];
    }
  });

  if (req.file) {
    donation.image = `/uploads/${req.file.filename}`;
  }

  validateDonationDates(donation.preparationTime, donation.consumeBefore);

  await donation.save();
  await donation.populate('restaurant', 'name organizationName phone address verificationStatus');

  res.status(200).json({
    success: true,
    message: 'Food donation updated successfully',
    donation
  });
});

// DELETE /api/donations/:id
const deleteDonation = asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id);

  if (!donation) {
    throw new AppError('Food donation not found', 404);
  }

  if (donation.restaurant.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to delete this donation', 403);
  }

  if (!['available', 'expired', 'cancelled'].includes(donation.status)) {
    throw new AppError('Assigned or completed donations cannot be deleted', 400);
  }

  await Delivery.deleteMany({ donation: donation._id, status: 'Cancelled' });
  await donation.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Food donation deleted successfully'
  });
});

module.exports = {
  createDonation,
  getDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation
};
