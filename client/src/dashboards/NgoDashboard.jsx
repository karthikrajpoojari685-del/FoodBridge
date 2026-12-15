import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  History,
  PackageOpen,
  Truck
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { FOOD_CATEGORIES, formatDateTime } from '../utils/constants';
import StatCard from '../components/StatCard';
import DonationCard from '../components/DonationCard';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

const NgoDashboard = () => {
  const { user, setUser } = useAuth();
  const [activeTab, setActiveTab] = useState('incoming');
  const [availableDonations, setAvailableDonations] = useState([]);
  const [incomingDeliveries, setIncomingDeliveries] = useState([]);
  const [donationHistory, setDonationHistory] = useState([]);
  const [foodRequests, setFoodRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Food Request form
  const [reqForm, setReqForm] = useState({
    foodCategory: FOOD_CATEGORIES[0],
    requiredMeals: 30,
    description: ''
  });
  const [reqSubmitting, setReqSubmitting] = useState(false);

  // Organization Profile form
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    organizationName: user?.organizationName || '',
    phone: user?.phone || '',
    address: user?.address || ''
  });
  const [profileSubmitting, setProfileSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ngoDonRes, reqRes, profRes] = await Promise.all([
        api.get('/ngos/donations'),
        api.get('/ngos/requests'),
        api.get('/ngos/profile')
      ]);
      setAvailableDonations(ngoDonRes.data.availableDonations || []);
      setIncomingDeliveries(ngoDonRes.data.incomingDeliveries || []);
      setDonationHistory(ngoDonRes.data.donationHistory || []);
      setFoodRequests(reqRes.data.requests || []);
      const prof = profRes.data.profile;
      if (prof) {
        setProfileForm({
          name: prof.name || '',
          organizationName: prof.organizationName || '',
          phone: prof.phone || '',
          address: prof.address || ''
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load NGO dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelivery = async (deliveryId) => {
    setError('');
    setSuccess('');
    try {
      await api.post(`/deliveries/${deliveryId}/confirm`);
      setSuccess('Delivery confirmed! Meals added to your history and volunteer demo compensation generated.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not confirm delivery.'));
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setReqSubmitting(true);
      await api.post('/ngos/requests', {
        foodCategory: reqForm.foodCategory,
        requiredMeals: Number(reqForm.requiredMeals),
        description: reqForm.description.trim()
      });
      setSuccess('Food request submitted and visible to volunteers.');
      setReqForm({ foodCategory: FOOD_CATEGORIES[0], requiredMeals: 30, description: '' });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to submit food request.'));
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleRequestStatus = async (id, status) => {
    setError('');
    try {
      await api.put(`/ngos/requests/${id}`, { status });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update request status.'));
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setProfileSubmitting(true);
      const { data } = await api.put('/ngos/profile', profileForm);
      if (data.profile) setUser(data.profile);
      setSuccess('Organization profile updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update organization profile.'));
    } finally {
      setProfileSubmitting(false);
    }
  };

  const totalConfirmedMeals = donationHistory
    .filter((d) => d.status === 'Confirmed')
    .reduce((sum, d) => sum + (d.donation?.mealsCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Incoming Deliveries"
          value={incomingDeliveries.length}
          subtitle="Assigned or awaiting confirmation"
          icon={Truck}
          accent="orange"
        />
        <StatCard
          title="Available Donations"
          value={availableDonations.length}
          subtitle="Unassigned surplus listings"
          icon={PackageOpen}
        />
        <StatCard
          title="Open Food Requests"
          value={foodRequests.filter((r) => r.status === 'open').length}
          subtitle="Active community needs"
          icon={ClipboardList}
        />
        <StatCard
          title="Meals Received"
          value={totalConfirmedMeals}
          subtitle={`${donationHistory.filter((d) => d.status === 'Confirmed').length} confirmed deliveries`}
          icon={CheckCircle2}
          accent="orange"
        />
      </div>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-forest-200 pb-3">
        {[
          { id: 'incoming', label: `Incoming Deliveries (${incomingDeliveries.length})`, icon: Truck },
          { id: 'browse', label: `Browse Donations (${availableDonations.length})`, icon: PackageOpen },
          { id: 'requests', label: `Food Requests (${foodRequests.length})`, icon: ClipboardList },
          { id: 'history', label: `Donation History (${donationHistory.length})`, icon: History },
          { id: 'profile', label: 'Organization Profile', icon: Building2 }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-forest-600 text-white'
                  : 'bg-white text-forest-700 border border-forest-200 hover:bg-forest-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading NGO portal..." />
      ) : (
        <>
          {/* Incoming Deliveries */}
          {activeTab === 'incoming' && (
            <div className="space-y-4">
              {incomingDeliveries.length === 0 ? (
                <div className="bg-white rounded-2xl border border-forest-100 p-10 text-center">
                  <p className="font-bold text-forest-800">No incoming deliveries right now</p>
                  <p className="text-sm text-slate-600 mt-1">
                    {user?.verificationStatus === 'verified'
                      ? 'Submit a food request so volunteer couriers can route surplus donations to you.'
                      : 'Once an Admin verifies your NGO, volunteers can assign deliveries to you.'}
                  </p>
                </div>
              ) : (
                incomingDeliveries.map((del) => (
                  <div
                    key={del._id}
                    className="bg-white rounded-2xl border border-forest-100 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold text-forest-800">
                          {del.donation?.foodName || 'Removed Donation'}
                        </h3>
                        <StatusBadge status={del.status} />
                        {del.donation?.foodType && <StatusBadge status={del.donation.foodType} />}
                      </div>
                      <p className="text-xs text-slate-600">
                        {del.donation?.mealsCount} meals • {del.donation?.quantity} • From{' '}
                        <strong>
                          {del.donation?.restaurant?.organizationName ||
                            del.donation?.restaurant?.name}
                        </strong>
                      </p>
                      <p className="text-xs text-slate-500">
                        Volunteer: <strong>{del.volunteer?.name}</strong> ({del.volunteer?.phone}) •
                        Distance: {del.distance} km
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {del.status === 'Delivered' ? (
                        <button
                          type="button"
                          onClick={() => handleConfirmDelivery(del._id)}
                          className="px-5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold shadow-sm"
                        >
                          Confirm Received Food
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-2 rounded-xl">
                          Waiting for volunteer to mark Delivered
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Browse Available Donations */}
          {activeTab === 'browse' && (
            <div>
              {availableDonations.length === 0 ? (
                <div className="bg-white rounded-2xl border border-forest-100 p-10 text-center">
                  <p className="font-bold text-forest-800">No available donations at the moment</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableDonations.map((don) => (
                    <DonationCard
                      key={don._id}
                      donation={don}
                      actionSlot={
                        <button
                          type="button"
                          onClick={() => {
                            setReqForm({
                              foodCategory: don.category,
                              requiredMeals: don.mealsCount,
                              description: `Interested in receiving ${don.foodName} (${don.mealsCount} meals).`
                            });
                            setActiveTab('requests');
                          }}
                          className="w-full py-2 px-4 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold"
                        >
                          Request Similar Category
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Food Requests */}
          {activeTab === 'requests' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-forest-100 p-6 shadow-sm space-y-4">
                <h3 className="text-lg font-bold text-forest-800">Submit Food Request</h3>
                <form onSubmit={handleCreateRequest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Food Category *
                    </label>
                    <select
                      value={reqForm.foodCategory}
                      onChange={(e) => setReqForm((p) => ({ ...p, foodCategory: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-forest-500 focus:outline-none"
                    >
                      {FOOD_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Required Meals *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={reqForm.requiredMeals}
                      onChange={(e) => setReqForm((p) => ({ ...p, requiredMeals: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description & Community Need *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reqForm.description}
                      onChange={(e) => setReqForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Describe meal timings, dietary preferences, or shelter needs..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reqSubmitting}
                    className="w-full py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-60 text-white text-sm font-semibold"
                  >
                    {reqSubmitting ? 'Submitting...' : 'Submit Food Request'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="font-bold text-forest-800">My Submitted Food Requests</h3>
                </div>
                {foodRequests.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No food requests submitted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {foodRequests.map((reqItem) => (
                      <div
                        key={reqItem._id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-forest-800">
                              {reqItem.foodCategory}
                            </span>
                            <StatusBadge status={reqItem.status} />
                          </div>
                          <p className="text-xs font-semibold text-accent-600">
                            {reqItem.requiredMeals} meals needed
                          </p>
                          <p className="text-xs text-slate-600">{reqItem.description}</p>
                        </div>
                        {reqItem.status === 'open' && (
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRequestStatus(reqItem._id, 'fulfilled')}
                              className="px-3 py-1.5 rounded-lg bg-forest-50 text-forest-700 border border-forest-200 text-xs font-semibold hover:bg-forest-100"
                            >
                              Mark Fulfilled
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestStatus(reqItem._id, 'closed')}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                            >
                              Close
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Donation History */}
          {activeTab === 'history' && (
            <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
              {donationHistory.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">
                  No completed or past deliveries yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3.5">Food Donation</th>
                        <th className="px-5 py-3.5">Restaurant</th>
                        <th className="px-5 py-3.5">Volunteer</th>
                        <th className="px-5 py-3.5">Meals</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Confirmed At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {donationHistory.map((item) => (
                        <tr key={item._id}>
                          <td className="px-5 py-4 font-semibold text-forest-800">
                            {item.donation?.foodName || 'Removed Donation'}
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-600">
                            {item.donation?.restaurant?.organizationName ||
                              item.donation?.restaurant?.name}
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-600">
                            {item.volunteer?.name}
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {item.donation?.mealsCount}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-500">
                            {formatDateTime(item.confirmedAt || item.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Organization Profile */}
          {activeTab === 'profile' && (
            <div className="max-w-xl bg-white rounded-2xl border border-forest-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-forest-800">Update Organization Profile</h3>
                <StatusBadge status={user?.verificationStatus} />
              </div>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NGO Organization Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.organizationName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, organizationName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    required
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={profileSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-semibold"
                >
                  {profileSubmitting ? 'Saving...' : 'Save Organization Profile'}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NgoDashboard;
