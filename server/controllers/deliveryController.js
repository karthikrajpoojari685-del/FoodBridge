const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const Compensation = require('../models/Compensation');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  getCompensationRates,
  calculateCompensationBreakdown,
  generateCompensationForDelivery
} = require('../services/compensationService');

// POST /api/deliveries/accept/:donationId
const acceptDonation = asyncHandler(async (req, res) => {
  const { donationId } = req.params;
  const { ngoId, distance } = req.body;

  if (!ngoId) {
    throw new AppError('A verified NGO destination (ngoId) must be selected', 400);
  }

  const parsedDistance = Number(distance);
  if (Number.isNaN(parsedDistance) || parsedDistance < 0.1 || parsedDistance > 500) {
    throw new AppError('Valid delivery distance (0.1 to 500 km) is required', 400);
  }

  // Verify NGO eligibility: must exist, have role 'ngo', and be verified
  const ngo = await User.findById(ngoId);
  if (!ngo || ngo.role !== 'ngo') {
    throw new AppError('Selected recipient is not a valid NGO', 400);
  }
  if (ngo.verificationStatus !== 'verified') {
    throw new AppError('Only verified NGOs are eligible to receive assigned donations', 403);
  }

  const now = new Date();

  // Atomic conditional update prevents race conditions & duplicate volunteer assignments
  const assignedDonation = await FoodDonation.findOneAndUpdate(
    {
      _id: donationId,
      status: 'available',
      consumeBefore: { $gt: now }
    },
    { $set: { status: 'assigned' } },
    { new: true }
  );

  if (!assignedDonation) {
    const existing = await FoodDonation.findById(donationId);
    if (!existing) {
      throw new AppError('Food donation not found', 404);
    }
    if (existing.consumeBefore <= now) {
      if (existing.status === 'available') {
        existing.status = 'expired';
        await existing.save();
      }
      throw new AppError('Expired donations cannot be accepted', 400);
    }
    throw new AppError('This donation has already been assigned to another volunteer', 409);
  }

  let delivery;
  try {
    delivery = await Delivery.create({
      donation: assignedDonation._id,
      volunteer: req.user._id,
      ngo: ngo._id,
      distance: parsedDistance,
      compensation: 0, // Calculated only after verified delivery completion
      status: 'Assigned'
    });
  } catch (err) {
    // Roll back donation status if delivery creation fails
    await FoodDonation.findByIdAndUpdate(assignedDonation._id, { $set: { status: 'available' } });
    throw err;
  }

  const rates = await getCompensationRates();
  const estimate = calculateCompensationBreakdown(parsedDistance, rates);

  await delivery.populate([
    {
      path: 'donation',
      populate: { path: 'restaurant', select: 'name organizationName phone address' }
    },
    { path: 'ngo', select: 'name organizationName phone address verificationStatus' },
    { path: 'volunteer', select: 'name phone' }
  ]);

  res.status(201).json({
    success: true,
    message: 'Delivery accepted successfully',
    delivery,
    estimatedCompensation: estimate.totalAmount,
    compensationEstimateBreakdown: estimate
  });
});

// GET /api/deliveries/my-deliveries
const getMyDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await Delivery.find({ volunteer: req.user._id })
    .populate({
      path: 'donation',
      populate: { path: 'restaurant', select: 'name organizationName phone address' }
    })
    .populate('ngo', 'name organizationName phone address verificationStatus')
    .sort({ createdAt: -1 })
    .lean();

  const deliveryIds = deliveries.map((d) => d._id);
  const compensations = await Compensation.find({ delivery: { $in: deliveryIds } }).lean();
  const compMap = new Map(compensations.map((c) => [c.delivery.toString(), c]));
  const rates = await getCompensationRates();

  const enriched = deliveries.map((d) => {
    const estimate = calculateCompensationBreakdown(d.distance, rates);
    return {
      ...d,
      estimatedCompensation: estimate.totalAmount,
      compensationRecord: compMap.get(d._id.toString()) || null
    };
  });

  res.status(200).json({
    success: true,
    count: enriched.length,
    rates: {
      baseCompensation: rates.baseCompensation,
      perKmRate: rates.perKmRate
    },
    deliveries: enriched
  });
});

// PUT /api/deliveries/:id/status
const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const delivery = await Delivery.findById(req.params.id);

  if (!delivery) {
    throw new AppError('Delivery not found', 404);
  }

  if (delivery.volunteer.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to update this delivery', 403);
  }

  if (!['Picked Up', 'Delivered', 'Cancelled'].includes(status)) {
    throw new AppError('Volunteers can only update status to Picked Up, Delivered, or Cancelled', 400);
  }

  const allowedTransitions = {
    Assigned: ['Picked Up', 'Cancelled'],
    'Picked Up': ['Delivered']
  };

  const validNext = allowedTransitions[delivery.status] || [];
  if (!validNext.includes(status)) {
    throw new AppError(
      `Invalid status transition from '${delivery.status}' to '${status}'`,
      400
    );
  }

  const donation = await FoodDonation.findById(delivery.donation);
  if (!donation) {
    throw new AppError('Associated food donation not found', 404);
  }

  delivery.status = status;

  if (status === 'Picked Up') {
    delivery.pickedUpAt = new Date();
    donation.status = 'picked_up';
  } else if (status === 'Delivered') {
    delivery.deliveredAt = new Date();
    donation.status = 'delivered';
  } else if (status === 'Cancelled') {
    donation.status = donation.consumeBefore > new Date() ? 'available' : 'expired';
  }

  await donation.save();
  await delivery.save();

  await delivery.populate([
    {
      path: 'donation',
      populate: { path: 'restaurant', select: 'name organizationName phone address' }
    },
    { path: 'ngo', select: 'name organizationName phone address verificationStatus' }
  ]);

  res.status(200).json({
    success: true,
    message: `Delivery status updated to ${status}`,
    delivery
  });
});

// POST /api/deliveries/:id/confirm
const confirmDelivery = asyncHandler(async (req, res) => {
  if (req.user.verificationStatus !== 'verified') {
    throw new AppError('Only verified NGOs can confirm deliveries', 403);
  }

  const delivery = await Delivery.findById(req.params.id);
  if (!delivery) {
    throw new AppError('Delivery not found', 404);
  }

  if (delivery.ngo.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to confirm this delivery', 403);
  }

  if (delivery.status === 'Confirmed') {
    throw new AppError('This delivery has already been confirmed', 400);
  }

  if (delivery.status !== 'Delivered') {
    throw new AppError('Delivery can only be confirmed after the volunteer marks it Delivered', 400);
  }

  delivery.status = 'Confirmed';
  delivery.confirmedAt = new Date();

  const compensationRecord = await generateCompensationForDelivery(delivery);
  delivery.compensation = compensationRecord.totalAmount;
  await delivery.save();

  await FoodDonation.findByIdAndUpdate(delivery.donation, {
    $set: { status: 'confirmed' }
  });

  await delivery.populate([
    {
      path: 'donation',
      populate: { path: 'restaurant', select: 'name organizationName phone address' }
    },
    { path: 'volunteer', select: 'name phone' },
    { path: 'ngo', select: 'name organizationName phone address' }
  ]);

  res.status(200).json({
    success: true,
    message: 'Delivery confirmed and demo volunteer compensation calculated',
    delivery,
    compensation: compensationRecord
  });
});

// GET /api/deliveries/rates
const getRates = asyncHandler(async (_req, res) => {
  const rates = await getCompensationRates();
  res.status(200).json({
    success: true,
    rates: {
      baseCompensation: rates.baseCompensation,
      perKmRate: rates.perKmRate
    }
  });
});

module.exports = {
  acceptDonation,
  getMyDeliveries,
  updateDeliveryStatus,
  confirmDelivery,
  getRates
};
