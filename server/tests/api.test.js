const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');
const FoodDonation = require('../models/FoodDonation');
const Delivery = require('../models/Delivery');
const Compensation = require('../models/Compensation');
const PlatformConfig = require('../models/PlatformConfig');
const FoodRequest = require('../models/FoodRequest');
const FoundationContribution = require('../models/FoundationContribution');

let mongoServer;

const futureIso = (hours = 6) => new Date(Date.now() + hours * 3600 * 1000).toISOString();
const pastIso = (hours = 2) => new Date(Date.now() - hours * 3600 * 1000).toISOString();

describe('FoodBridge API Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      FoodDonation.deleteMany({}),
      Delivery.deleteMany({}),
      Compensation.deleteMany({}),
      PlatformConfig.deleteMany({}),
      FoodRequest.deleteMany({}),
      FoundationContribution.deleteMany({})
    ]);
  });

  async function createAdminAndToken() {
    await User.create({
      name: 'Super Admin',
      email: 'admin@foodbridge.test',
      password: 'Password123!',
      phone: '9999999999',
      role: 'admin',
      address: 'HQ Street',
      verificationStatus: 'verified'
    });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@foodbridge.test', password: 'Password123!' });
    return res.body.token;
  }

  async function registerUser(overrides = {}) {
    const payload = {
      name: 'Test User',
      email: `user_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`,
      password: 'Password123!',
      phone: '9876543210',
      role: 'restaurant',
      address: '123 Main Street',
      ...overrides
    };
    const res = await request(app).post('/api/auth/register').send(payload);
    return res;
  }

  it('1. Registers users with valid roles and hashes password, blocking admin self-registration', async () => {
    const res = await registerUser({
      name: 'Bistro One',
      email: 'bistro@test.com',
      role: 'restaurant'
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'restaurant');
    assert.equal(res.body.user.verificationStatus, 'pending');
    assert.equal(res.body.user.password, undefined);

    // Block duplicate email
    const dupRes = await registerUser({ email: 'bistro@test.com', role: 'restaurant' });
    assert.equal(dupRes.status, 409);

    // Block admin self-registration
    const adminAttempt = await registerUser({ email: 'badadmin@test.com', role: 'admin' });
    assert.equal(adminAttempt.status, 403);
  });

  it('2 & 3. Logs in with valid credentials and rejects invalid login', async () => {
    await registerUser({ email: 'vol@test.com', password: 'Secret123!', role: 'volunteer' });

    const okLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'vol@test.com', password: 'Secret123!' });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.body.token);
    assert.equal(okLogin.body.user.role, 'volunteer');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okLogin.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'vol@test.com');

    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'vol@test.com', password: 'WrongPassword' });
    assert.equal(wrongPass.status, 401);
    assert.equal(wrongPass.body.success, false);
  });

  it('4. Enforces role-based authorization on protected endpoints', async () => {
    const volRes = await registerUser({ email: 'v1@test.com', role: 'volunteer' });
    const restRes = await registerUser({ email: 'r1@test.com', role: 'restaurant' });
    const ngoRes = await registerUser({ email: 'n1@test.com', role: 'ngo' });

    // Unauthenticated rejected
    const noAuth = await request(app).get('/api/admin/dashboard');
    assert.equal(noAuth.status, 401);

    // Volunteer cannot create donation
    const volDonation = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${volRes.body.token}`)
      .send({ foodName: 'Rice' });
    assert.equal(volDonation.status, 403);

    // Restaurant cannot access NGO profile
    const restNgo = await request(app)
      .get('/api/ngos/profile')
      .set('Authorization', `Bearer ${restRes.body.token}`);
    assert.equal(restNgo.status, 403);

    // NGO cannot access admin dashboard
    const ngoAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${ngoRes.body.token}`);
    assert.equal(ngoAdmin.status, 403);
  });

  it('5 & 6. Creates, validates unexpired food, edits, and deletes unassigned donation', async () => {
    const restRes = await registerUser({ email: 'chef@test.com', role: 'restaurant' });
    const otherRest = await registerUser({ email: 'other@test.com', role: 'restaurant' });
    const token = restRes.body.token;

    // Reject expired donation
    const expiredRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        foodName: 'Stale Salad',
        description: 'Expired item',
        category: 'Cooked Meals',
        quantity: '5 kg',
        mealsCount: 10,
        foodType: 'veg',
        pickupAddress: '10 Food St',
        availablePickupTime: 'Now',
        preparationTime: pastIso(5),
        consumeBefore: pastIso(1)
      });
    assert.equal(expiredRes.status, 400);

    // Create valid donation
    const createRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        foodName: 'Fresh Pasta Trays',
        description: 'Warm vegetarian pasta trays',
        category: 'Cooked Meals',
        quantity: '10 kg',
        mealsCount: 25,
        foodType: 'veg',
        pickupAddress: '10 Food St',
        availablePickupTime: '5 PM - 8 PM',
        preparationTime: pastIso(1),
        consumeBefore: futureIso(8)
      });
    assert.equal(createRes.status, 201);
    const donationId = createRes.body.donation._id;

    // Other restaurant cannot edit
    const hijackRes = await request(app)
      .put(`/api/donations/${donationId}`)
      .set('Authorization', `Bearer ${otherRest.body.token}`)
      .send({ mealsCount: 99 });
    assert.equal(hijackRes.status, 403);

    // Owner edits donation
    const editRes = await request(app)
      .put(`/api/donations/${donationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ foodName: 'Fresh Penne Pasta Trays', mealsCount: 30 });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.donation.foodName, 'Fresh Penne Pasta Trays');
    assert.equal(editRes.body.donation.mealsCount, 30);

    // Owner deletes unassigned donation
    const delRes = await request(app)
      .delete(`/api/donations/${donationId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it('7, 8, 9, 10, 11 & 12. Full delivery lifecycle, atomic duplicate prevention, NGO confirmation, compensation & admin controls', async () => {
    const adminToken = await createAdminAndToken();
    const restRes = await registerUser({ email: 'rest@test.com', role: 'restaurant' });
    const vol1Res = await registerUser({ email: 'vol1@test.com', role: 'volunteer' });
    const vol2Res = await registerUser({ email: 'vol2@test.com', role: 'volunteer' });
    const ngoRes = await registerUser({
      name: 'Hope NGO',
      email: 'ngo@test.com',
      role: 'ngo'
    });

    const ngoId = ngoRes.body.user._id;

    // Restaurant creates donation
    const donRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${restRes.body.token}`)
      .send({
        foodName: 'Mixed Rice & Curry',
        description: 'Nutritious packed meal boxes',
        category: 'Cooked Meals',
        quantity: '20 boxes',
        mealsCount: 20,
        foodType: 'veg',
        pickupAddress: '22 Market Ave',
        availablePickupTime: '4 PM - 7 PM',
        preparationTime: pastIso(1),
        consumeBefore: futureIso(10)
      });
    assert.equal(donRes.status, 201);
    const donationId = donRes.body.donation._id;

    // Unverified NGO cannot receive assigned donation
    const unverifiedAccept = await request(app)
      .post(`/api/deliveries/accept/${donationId}`)
      .set('Authorization', `Bearer ${vol1Res.body.token}`)
      .send({ ngoId, distance: 5 });
    assert.equal(unverifiedAccept.status, 403);

    // Admin verifies NGO
    const verifyRes = await request(app)
      .put(`/api/admin/users/${ngoId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'verified' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.user.verificationStatus, 'verified');

    // Admin updates compensation rates: Base 60 + (distance * 15)
    const configRes = await request(app)
      .put('/api/admin/config')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ baseCompensation: 60, perKmRate: 15 });
    assert.equal(configRes.status, 200);

    // Concurrent acceptance by two volunteers -> only one succeeds!
    const [accept1, accept2] = await Promise.all([
      request(app)
        .post(`/api/deliveries/accept/${donationId}`)
        .set('Authorization', `Bearer ${vol1Res.body.token}`)
        .send({ ngoId, distance: 8 }),
      request(app)
        .post(`/api/deliveries/accept/${donationId}`)
        .set('Authorization', `Bearer ${vol2Res.body.token}`)
        .send({ ngoId, distance: 8 })
    ]);

    const statuses = [accept1.status, accept2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const winner = accept1.status === 201 ? { res: accept1, token: vol1Res.body.token } : { res: accept2, token: vol2Res.body.token };
    const deliveryId = winner.res.body.delivery._id;
    assert.equal(winner.res.body.delivery.status, 'Assigned');
    assert.equal(winner.res.body.delivery.compensation, 0); // Not calculated until confirmed
    assert.equal(winner.res.body.estimatedCompensation, 180); // 60 + 8*15

    // Restaurant cannot delete assigned donation
    const deleteAssigned = await request(app)
      .delete(`/api/donations/${donationId}`)
      .set('Authorization', `Bearer ${restRes.body.token}`);
    assert.equal(deleteAssigned.status, 400);

    // Invalid direct skip from Assigned -> Delivered rejected
    const skipRes = await request(app)
      .put(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${winner.token}`)
      .send({ status: 'Delivered' });
    assert.equal(skipRes.status, 400);

    // Volunteer marks Picked Up -> Delivered
    const pickupRes = await request(app)
      .put(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${winner.token}`)
      .send({ status: 'Picked Up' });
    assert.equal(pickupRes.status, 200);
    assert.equal(pickupRes.body.delivery.status, 'Picked Up');

    const deliveredRes = await request(app)
      .put(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${winner.token}`)
      .send({ status: 'Delivered' });
    assert.equal(deliveredRes.status, 200);
    assert.equal(deliveredRes.body.delivery.status, 'Delivered');

    // NGO confirms delivery -> triggers compensation calculation (60 + 8*15 = 180)
    const confirmRes = await request(app)
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('Authorization', `Bearer ${ngoRes.body.token}`);
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.delivery.status, 'Confirmed');
    assert.equal(confirmRes.body.delivery.compensation, 180);
    assert.equal(confirmRes.body.compensation.baseAmount, 60);
    assert.equal(confirmRes.body.compensation.distanceAmount, 120);
    assert.equal(confirmRes.body.compensation.totalAmount, 180);
    assert.equal(confirmRes.body.compensation.paymentStatus, 'pending');

    // Duplicate NGO confirmation rejected -> prevents duplicate compensation
    const dupConfirm = await request(app)
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('Authorization', `Bearer ${ngoRes.body.token}`);
    assert.equal(dupConfirm.status, 400);

    const compCount = await Compensation.countDocuments({ delivery: deliveryId });
    assert.equal(compCount, 1);

    // Admin marks demo compensation as paid
    const compId = confirmRes.body.compensation._id;
    const payRes = await request(app)
      .put(`/api/admin/compensation/${compId}/pay`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(payRes.status, 200);
    assert.equal(payRes.body.compensation.paymentStatus, 'paid');

    // Foundation simulated contribution & Admin dashboard aggregation
    const contribRes = await request(app)
      .post('/api/foundation/contributions')
      .send({
        foundationName: 'Test Charity',
        amount: 2500,
        purpose: 'Volunteer Delivery Compensation Fund'
      });
    assert.equal(contribRes.status, 201);
    assert.equal(contribRes.body.contribution.isDemoRecord, true);

    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.stats.completedDeliveries, 1);
    assert.equal(dashRes.body.stats.totalMealsRescued, 20);
    assert.equal(dashRes.body.stats.totalVolunteerCompensation, 180);
    assert.equal(dashRes.body.stats.totalFoundationContributions, 2500);
  });

  it('13. Safely handles regex special characters in search and malformed JSON bodies', async () => {
    const searchRes = await request(app).get('/api/donations?search=(veg)+[special]*?');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.success, true);

    const badJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonRes.body.success, false);
  });
});
