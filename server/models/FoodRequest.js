const mongoose = require('mongoose');
const { FOOD_CATEGORIES } = require('./FoodDonation');

const foodRequestSchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'NGO reference is required']
    },
    foodCategory: {
      type: String,
      required: [true, 'Food category is required'],
      enum: {
        values: FOOD_CATEGORIES,
        message: 'Invalid food category'
      }
    },
    requiredMeals: {
      type: Number,
      required: [true, 'Required meals count is required'],
      min: [1, 'Required meals must be at least 1'],
      max: [10000, 'Required meals cannot exceed 10000']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'closed'],
      default: 'open'
    }
  },
  {
    timestamps: true
  }
);

foodRequestSchema.index({ ngo: 1, status: 1 });
foodRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('FoodRequest', foodRequestSchema);
