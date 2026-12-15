const dotenv = require('dotenv');
dotenv.config();

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const FoodRequest = require('../models/FoodRequest');
const FoundationContribution = require('../models/FoundationContribution');
const Compensation = require('../models/Compensation');
const PlatformConfig = require('../models/PlatformConfig');

const seedData = async ({ reset = false } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      FoodDonation.deleteMany({}),
      Delivery.deleteMany({}),
      FoodRequest.deleteMany({}),
      FoundationContribution.deleteMany({}),
      Compensation.deleteMany({}),
      PlatformConfig.deleteMany({})
    ]);
  }

  await PlatformConfig.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default', baseCompensation: 50, perKmRate: 12 } },
    { upsert: true, new: true }
  );

  const admin = await User.create({
    name: 'FoodBridge Admin',
    email: 'admin@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000001',
    role: 'admin',
    address: '100 Civic Center, Bengaluru',
    organizationName: 'FoodBridge HQ',
    verificationStatus: 'verified'
  });

  const restaurant1 = await User.create({
    name: 'Green Leaf Bistro',
    email: 'restaurant@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000002',
    role: 'restaurant',
    address: '42 MG Road, Indiranagar, Bengaluru',
    organizationName: 'Green Leaf Bistro',
    verificationStatus: 'verified'
  });

  const restaurant2 = await User.create({
    name: 'Sunrise Bakery & Kitchen',
    email: 'bakery@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000003',
    role: 'restaurant',
    address: '18 Church Street, Bengaluru',
    organizationName: 'Sunrise Bakery & Kitchen',
    verificationStatus: 'pending'
  });

  const volunteer = await User.create({
    name: 'Aarav Sharma',
    email: 'volunteer@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000004',
    role: 'volunteer',
    address: '77 Koramangala 4th Block, Bengaluru',
    verificationStatus: 'verified'
  });

  const ngoVerified = await User.create({
    name: 'Hope Meals Foundation',
    email: 'ngo@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000005',
    role: 'ngo',
    address: '210 Jayanagar 3rd Block, Bengaluru',
    organizationName: 'Hope Meals Foundation',
    verificationStatus: 'verified'
  });

  const ngoPending = await User.create({
    name: 'Care Community Shelter',
    email: 'carengo@foodbridge.org',
    password: 'Password123!',
    phone: '+91 9800000006',
    role: 'ngo',
    address: '95 Whitefield Main Rd, Bengaluru',
    organizationName: 'Care Community Shelter',
    verificationStatus: 'pending'
  });

  const now = new Date();
  const hoursAgo = (h) => new Date(now.getTime() - h * 60 * 60 * 1000);
  const hoursFromNow = (h) => new Date(now.getTime() + h * 60 * 60 * 1000);

  const donations = await FoodDonation.create([
    {
      restaurant: restaurant1._id,
      foodName: 'Vegetable Biryani & Raita Trays',
      description: 'Freshly prepared aromatic vegetable biryani packed in food-grade foil trays.',
      category: 'Cooked Meals',
      quantity: '18 kg',
      mealsCount: 45,
      foodType: 'veg',
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
      pickupAddress: '42 MG Road, Indiranagar, Bengaluru',
      availablePickupTime: 'Today, 4:00 PM - 7:30 PM',
      preparationTime: hoursAgo(1),
      consumeBefore: hoursFromNow(8),
      status: 'available'
    },
    {
      restaurant: restaurant2._id,
      foodName: 'Artisan Whole Wheat Loaves & Muffins',
      description: 'Unsold morning-baked whole wheat bread loaves and bran muffins.',
      category: 'Bakery & Bread',
      quantity: '30 packs',
      mealsCount: 30,
      foodType: 'veg',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
      pickupAddress: '18 Church Street, Bengaluru',
      availablePickupTime: 'Today, 5:00 PM - 8:00 PM',
      preparationTime: hoursAgo(3),
      consumeBefore: hoursFromNow(14),
      status: 'available'
    },
    {
      restaurant: restaurant1._id,
      foodName: 'Grilled Chicken & Herb Rice Bowls',
      description: 'Individually sealed balanced protein and rice meal boxes from corporate lunch.',
      category: 'Cooked Meals',
      quantity: '25 boxes',
      mealsCount: 25,
      foodType: 'non-veg',
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      pickupAddress: '42 MG Road, Indiranagar, Bengaluru',
      availablePickupTime: 'Today, 3:30 PM - 6:00 PM',
      preparationTime: hoursAgo(1),
      consumeBefore: hoursFromNow(6),
      status: 'available'
    },
    {
      restaurant: restaurant1._id,
      foodName: 'Dal Tadka & Jeera Rice Family Packs',
      description: 'Nutritious vegetarian Indian meal packs delivered to community kitchen.',
      category: 'Cooked Meals',
      quantity: '24 kg',
      mealsCount: 60,
      foodType: 'veg',
      image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
      pickupAddress: '42 MG Road, Indiranagar, Bengaluru',
      availablePickupTime: 'Completed',
      preparationTime: hoursAgo(8),
      consumeBefore: hoursFromNow(4),
      status: 'confirmed'
    }
  ]);

  const confirmedDonation = donations[3];
  const distanceKm = 6.5;
  const totalComp = 50 + distanceKm * 12;

  const confirmedDelivery = await Delivery.create({
    donation: confirmedDonation._id,
    volunteer: volunteer._id,
    ngo: ngoVerified._id,
    distance: distanceKm,
    compensation: totalComp,
    status: 'Confirmed',
    pickedUpAt: hoursAgo(5),
    deliveredAt: hoursAgo(4),
    confirmedAt: hoursAgo(3)
  });

  await Compensation.create({
    volunteer: volunteer._id,
    delivery: confirmedDelivery._id,
    baseAmount: 50,
    distanceAmount: distanceKm * 12,
    totalAmount: totalComp,
    paymentStatus: 'paid',
    paidAt: hoursAgo(2),
    isDemoRecord: true
  });

  await FoodRequest.create({
    ngo: ngoVerified._id,
    foodCategory: 'Cooked Meals',
    requiredMeals: 50,
    description: 'Evening dinner support for 50 elderly residents and day-labor families.',
    status: 'open'
  });

  await FoundationContribution.create([
    {
      foundationName: 'GreenFuture Philanthropy (Demo)',
      amount: 5000,
      purpose: 'Volunteer Delivery Compensation Fund',
      status: 'Simulated (Demo)',
      isDemoRecord: true
    },
    {
      foundationName: 'Urban Hunger Relief Trust (Demo)',
      amount: 3500,
      purpose: 'Cold-Chain & Food Packaging',
      status: 'Simulated (Demo)',
      isDemoRecord: true
    }
  ]);

  return { admin, restaurant1, restaurant2, volunteer, ngoVerified, ngoPending };
};

const seedDatabaseIfEmpty = async () => {
  const existingCount = await User.countDocuments();
  if (existingCount === 0) {
    await seedData({ reset: false });
    console.log('Seeded initial FoodBridge demo data.');
  }
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedData({ reset: true });
      console.log('Database seeded successfully with demo credentials.');
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedData, seedDatabaseIfEmpty };
