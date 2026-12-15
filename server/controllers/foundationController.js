const FoundationContribution = require('../models/FoundationContribution');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/foundation/contributions
const createContribution = asyncHandler(async (req, res) => {
  const { foundationName, amount, purpose } = req.body;

  if (!foundationName || !amount || !purpose) {
    throw new AppError('Foundation name, amount, and purpose are required', 400);
  }

  const parsedAmount = Number(amount);
  if (Number.isNaN(parsedAmount) || parsedAmount < 1) {
    throw new AppError('Contribution amount must be at least 1', 400);
  }

  const contribution = await FoundationContribution.create({
    foundationName,
    amount: parsedAmount,
    purpose,
    status: 'Simulated (Demo)',
    isDemoRecord: true
  });

  res.status(201).json({
    success: true,
    message: 'Demonstration contribution recorded (no real money transferred)',
    contribution
  });
});

// GET /api/foundation/contributions
const getContributions = asyncHandler(async (_req, res) => {
  const [contributions, totalAgg] = await Promise.all([
    FoundationContribution.find().sort({ createdAt: -1 }),
    FoundationContribution.aggregate([
      { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
    ])
  ]);

  const totalContributions = totalAgg[0]?.totalAmount || 0;

  res.status(200).json({
    success: true,
    demoNotice: 'All foundation contributions are simulated demonstration records. No real money is transferred.',
    totalContributions,
    count: contributions.length,
    contributions
  });
});

module.exports = {
  createContribution,
  getContributions
};
