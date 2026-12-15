const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['Assigned', 'Picked Up', 'Delivered', 'Confirmed', 'Cancelled'];

const deliverySchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodDonation',
      required: [true, 'Donation reference is required']
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Volunteer reference is required']
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'NGO reference is required']
    },
    distance: {
      type: Number,
      required: [true, 'Distance in km is required'],
      min: [0.1, 'Distance must be at least 0.1 km'],
      max: [500, 'Distance cannot exceed 500 km']
    },
    compensation: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: {
        values: DELIVERY_STATUSES,
        message: 'Invalid delivery status'
      },
      default: 'Assigned'
    },
    pickedUpAt: {
      type: Date
    },
    deliveredAt: {
      type: Date
    },
    confirmedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Prevent multiple active delivery records for the same donation
deliverySchema.index(
  { donation: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['Assigned', 'Picked Up', 'Delivered', 'Confirmed'] }
    }
  }
);
deliverySchema.index({ volunteer: 1, status: 1 });
deliverySchema.index({ ngo: 1, status: 1 });

module.exports = mongoose.model('Delivery', deliverySchema);
module.exports.DELIVERY_STATUSES = DELIVERY_STATUSES;
