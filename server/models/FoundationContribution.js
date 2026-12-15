const mongoose = require('mongoose');

const FOUNDATION_PURPOSES = [
  'Volunteer Delivery Compensation Fund',
  'Cold-Chain & Food Packaging',
  'Emergency Community Meal Drives',
  'Platform Operations & Logistics'
];

const foundationContributionSchema = new mongoose.Schema(
  {
    foundationName: {
      type: String,
      required: [true, 'Foundation or contributor name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [120, 'Name cannot exceed 120 characters']
    },
    amount: {
      type: Number,
      required: [true, 'Contribution amount is required'],
      min: [1, 'Amount must be at least 1'],
      max: [10000000, 'Amount exceeds demonstration cap']
    },
    purpose: {
      type: String,
      required: [true, 'Funding purpose is required'],
      trim: true,
      maxlength: [150, 'Purpose cannot exceed 150 characters']
    },
    status: {
      type: String,
      enum: ['Simulated (Demo)'],
      default: 'Simulated (Demo)'
    },
    isDemoRecord: {
      type: Boolean,
      default: true,
      immutable: true
    }
  },
  {
    timestamps: true
  }
);

foundationContributionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('FoundationContribution', foundationContributionSchema);
module.exports.FOUNDATION_PURPOSES = FOUNDATION_PURPOSES;
