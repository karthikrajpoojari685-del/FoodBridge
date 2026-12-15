const mongoose = require('mongoose');

const compensationSchema = new mongoose.Schema(
  {
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Volunteer reference is required']
    },
    delivery: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: [true, 'Delivery reference is required'],
      unique: true // Prevents duplicate compensation generation per delivery
    },
    baseAmount: {
      type: Number,
      required: [true, 'Base amount is required'],
      min: 0
    },
    distanceAmount: {
      type: Number,
      required: [true, 'Distance amount is required'],
      min: 0
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: 0
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending'
    },
    paidAt: {
      type: Date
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

compensationSchema.index({ volunteer: 1, paymentStatus: 1 });
compensationSchema.index({ paymentStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Compensation', compensationSchema);
