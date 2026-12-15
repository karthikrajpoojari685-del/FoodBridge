const mongoose = require('mongoose');

const platformConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default'
    },
    baseCompensation: {
      type: Number,
      required: true,
      min: [0, 'Base compensation cannot be negative'],
      default: () => Number(process.env.DEFAULT_BASE_COMPENSATION || 50)
    },
    perKmRate: {
      type: Number,
      required: true,
      min: [0, 'Per-km rate cannot be negative'],
      default: () => Number(process.env.DEFAULT_PER_KM_RATE || 12)
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('PlatformConfig', platformConfigSchema);
