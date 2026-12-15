const mongoose = require('mongoose');

const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Bakery & Bread',
  'Fruits & Vegetables',
  'Dairy & Beverages',
  'Packaged Food',
  'Other'
];

const foodDonationSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Restaurant reference is required']
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      minlength: [2, 'Food name must be at least 2 characters'],
      maxlength: [120, 'Food name cannot exceed 120 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: FOOD_CATEGORIES,
        message: 'Invalid food category'
      }
    },
    quantity: {
      type: String,
      required: [true, 'Quantity is required'],
      trim: true,
      maxlength: [60, 'Quantity cannot exceed 60 characters']
    },
    mealsCount: {
      type: Number,
      required: [true, 'Number of meals is required'],
      min: [1, 'Number of meals must be at least 1'],
      max: [10000, 'Number of meals is unrealistically large']
    },
    foodType: {
      type: String,
      required: [true, 'Food type (veg/non-veg) is required'],
      enum: {
        values: ['veg', 'non-veg'],
        message: 'Food type must be veg or non-veg'
      }
    },
    image: {
      type: String,
      trim: true,
      default: ''
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
      maxlength: [250, 'Pickup address cannot exceed 250 characters']
    },
    availablePickupTime: {
      type: String,
      required: [true, 'Available pickup time window is required'],
      trim: true,
      maxlength: [100, 'Pickup time window cannot exceed 100 characters']
    },
    preparationTime: {
      type: Date,
      required: [true, 'Preparation timestamp is required']
    },
    consumeBefore: {
      type: Date,
      required: [true, 'Consume-before timestamp is required']
    },
    status: {
      type: String,
      enum: ['available', 'assigned', 'picked_up', 'delivered', 'confirmed', 'cancelled', 'expired'],
      default: 'available'
    }
  },
  {
    timestamps: true
  }
);

foodDonationSchema.index({ status: 1, consumeBefore: 1 });
foodDonationSchema.index({ restaurant: 1, createdAt: -1 });
foodDonationSchema.index({ category: 1 });

foodDonationSchema.pre('validate', function (next) {
  if (this.preparationTime && this.consumeBefore) {
    if (this.consumeBefore <= this.preparationTime) {
      this.invalidate('consumeBefore', 'Consume-before time must be after preparation time');
    }
  }
  next();
});

module.exports = mongoose.model('FoodDonation', foodDonationSchema);
module.exports.FOOD_CATEGORIES = FOOD_CATEGORIES;
