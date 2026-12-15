const PlatformConfig = require('../models/PlatformConfig');
const Compensation = require('../models/Compensation');

/**
 * Retrieve active compensation configuration, initializing defaults if absent.
 */
const getCompensationRates = async () => {
  let config = await PlatformConfig.findOne({ key: 'default' });
  if (!config) {
    config = await PlatformConfig.create({
      key: 'default',
      baseCompensation: Number(process.env.DEFAULT_BASE_COMPENSATION || 50),
      perKmRate: Number(process.env.DEFAULT_PER_KM_RATE || 12)
    });
  }
  return config;
};

/**
 * Compute compensation breakdown: base + (distanceKm * perKmRate)
 */
const calculateCompensationBreakdown = (distanceKm, rates) => {
  const baseAmount = Number(Number(rates.baseCompensation).toFixed(2));
  const distanceAmount = Number((Number(distanceKm) * Number(rates.perKmRate)).toFixed(2));
  const totalAmount = Number((baseAmount + distanceAmount).toFixed(2));
  return { baseAmount, distanceAmount, totalAmount };
};

/**
 * Generate a demo compensation record once a delivery is Confirmed by the NGO.
 * Idempotent: returns existing record if one already exists for this delivery.
 */
const generateCompensationForDelivery = async (delivery) => {
  const existing = await Compensation.findOne({ delivery: delivery._id });
  if (existing) {
    return existing;
  }

  const rates = await getCompensationRates();
  const { baseAmount, distanceAmount, totalAmount } = calculateCompensationBreakdown(
    delivery.distance,
    rates
  );

  const compensation = await Compensation.create({
    volunteer: delivery.volunteer,
    delivery: delivery._id,
    baseAmount,
    distanceAmount,
    totalAmount,
    paymentStatus: 'pending',
    isDemoRecord: true
  });

  return compensation;
};

module.exports = {
  getCompensationRates,
  calculateCompensationBreakdown,
  generateCompensationForDelivery
};
