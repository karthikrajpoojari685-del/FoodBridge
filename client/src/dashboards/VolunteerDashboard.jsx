import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Search,
  Truck,
  X
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { FOOD_CATEGORIES, formatDateTime } from '../utils/constants';
import StatCard from '../components/StatCard';
import DonationCard from '../components/DonationCard';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

const VolunteerDashboard = () => {
  const [donations, setDonations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [verifiedNgos, setVerifiedNgos] = useState([]);
  const [rates, setRates] = useState({ baseCompensation: 50, perKmRate: 12 });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('available');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal state for details & accepting delivery
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [selectedNgoId, setSelectedNgoId] = useState('');
  const [distance, setDistance] = useState('5');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ status: 'available' });
      if (category !== 'All') params.append('category', category);
      if (search.trim()) params.append('search', search.trim());

      const [donRes, delRes, ngoRes] = await Promise.all([
        api.get(`/donations?${params.toString()}`),
        api.get('/deliveries/my-deliveries'),
        api.get('/ngos/verified')
      ]);

      setDonations(donRes.data.donations || []);
      setDeliveries(delRes.data.deliveries || []);
      if (delRes.data.rates) setRates(delRes.data.rates);
      const ngos = ngoRes.data.ngos || [];
      setVerifiedNgos(ngos);
      if (ngos.length > 0 && !selectedNgoId) {
        setSelectedNgoId(ngos[0]._id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load volunteer workspace.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData();
  };

  const openAcceptModal = (donation) => {
    setAcceptTarget(donation);
    if (verifiedNgos.length > 0 && !selectedNgoId) {
      setSelectedNgoId(verifiedNgos[0]._id);
    }
    setDistance('5');
    setError('');
    setModalError('');
  };

  const estimatedComp = (() => {
    const d = Number(distance);
    if (Number.isNaN(d) || d <= 0) return 0;
    return Number((rates.baseCompensation + d * rates.perKmRate).toFixed(2));
  })();

  const handleAcceptDelivery = async (e) => {
    e.preventDefault();
    if (!acceptTarget) return;
    setError('');
    setModalError('');
    setSuccess('');

    try {
      setSubmitting(true);
      await api.post(`/deliveries/accept/${acceptTarget._id}`, {
        ngoId: selectedNgoId,
        distance: Number(distance)
      });
      setSuccess('Delivery accepted! Coordinate pickup and update status as you progress.');
      setAcceptTarget(null);
      setActiveTab('deliveries');
      await loadData();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Could not accept this donation.'));
      if (err?.response?.status === 409) {
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (deliveryId, status) => {
    setError('');
    setSuccess('');
    try {
      await api.put(`/deliveries/${deliveryId}/status`, { status });
      setSuccess(`Delivery marked as "${status}".`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update delivery status.'));
    }
  };

  const activeDeliveries = deliveries.filter((d) =>
    ['Assigned', 'Picked Up', 'Delivered'].includes(d.status)
  );
  const completedCount = deliveries.filter((d) => d.status === 'Confirmed').length;
  const earnedCompensation = deliveries
    .filter((d) => d.status === 'Confirmed')
    .reduce((sum, d) => sum + (d.compensation || 0), 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Available Pickups"
          value={donations.length}
          subtitle="Unexpired surplus donations"
          icon={MapPin}
          accent="orange"
        />
        <StatCard
          title="Active Deliveries"
          value={activeDeliveries.length}
          subtitle="In your active queue"
          icon={Truck}
        />
        <StatCard
          title="Confirmed Deliveries"
          value={completedCount}
          subtitle="Verified by NGOs"
          icon={CheckCircle2}
        />
        <StatCard
          title="Demo Compensation"
          value={`₹${earnedCompensation.toLocaleString()}`}
          subtitle={`Formula: ₹${rates.baseCompensation} + km × ₹${rates.perKmRate}`}
          icon={IndianRupee}
          accent="orange"
        />
      </div>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-forest-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('available')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === 'available'
              ? 'bg-forest-600 text-white'
              : 'bg-white text-forest-700 border border-forest-200 hover:bg-forest-50'
          }`}
        >
          Available Donations ({donations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('deliveries')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === 'deliveries'
              ? 'bg-forest-600 text-white'
              : 'bg-white text-forest-700 border border-forest-200 hover:bg-forest-50'
          }`}
        >
          My Deliveries ({deliveries.length})
        </button>
      </div>

      {activeTab === 'available' ? (
        <div className="space-y-5">
          {/* Search & Category Filter */}
          <div className="bg-white rounded-2xl border border-forest-100 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by food name, description, or pickup area..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-forest-600 text-white text-sm font-semibold hover:bg-forest-700"
              >
                Search
              </button>
            </form>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest-500"
            >
              <option value="All">All Food Categories</option>
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading available pickups..." />
          ) : donations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-forest-100 p-10 text-center">
              <p className="font-bold text-forest-800">No available donations found</p>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing your search filters or check back shortly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donations.map((donation) => (
                <DonationCard
                  key={donation._id}
                  donation={donation}
                  onViewDetails={setSelectedDonation}
                  actionSlot={
                    <button
                      type="button"
                      onClick={() => openAcceptModal(donation)}
                      className="w-full py-2 px-4 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold transition-colors"
                    >
                      Accept Delivery
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <LoadingSpinner label="Loading your assigned deliveries..." />
          ) : deliveries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-forest-100 p-10 text-center">
              <p className="font-bold text-forest-800">No deliveries accepted yet</p>
              <p className="text-sm text-slate-600 mt-1">
                Browse the &ldquo;Available Donations&rdquo; tab to claim your first pickup.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {deliveries.map((del) => {
                const rest = del.donation?.restaurant;
                const ngo = del.ngo;
                return (
                  <div
                    key={del._id}
                    className="bg-white rounded-2xl border border-forest-100 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-forest-800">
                          {del.donation?.foodName || 'Food Donation'}
                        </h3>
                        <StatusBadge status={del.status} />
                        {del.compensationRecord && (
                          <StatusBadge status={del.compensationRecord.paymentStatus} />
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {del.donation
                          ? `${del.donation.mealsCount} meals • ${del.donation.quantity} • ${del.donation.category}`
                          : 'Donation details unavailable'}
                      </p>

                      <div className="grid sm:grid-cols-2 gap-3 pt-2 text-xs">
                        <div className="p-3 rounded-xl bg-forest-50 border border-forest-100">
                          <p className="font-bold text-forest-800">Pickup From (Restaurant)</p>
                          <p className="text-slate-700 font-medium mt-0.5">
                            {rest?.organizationName || rest?.name}
                          </p>
                          <p className="text-slate-500">{del.donation?.pickupAddress}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-accent-50 border border-accent-100">
                          <p className="font-bold text-accent-700">Deliver To (Verified NGO)</p>
                          <p className="text-slate-700 font-medium mt-0.5">
                            {ngo?.organizationName || ngo?.name}
                          </p>
                          <p className="text-slate-500">{ngo?.address}</p>
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-64 shrink-0 flex flex-col justify-between gap-3 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-5">
                      <div>
                        <p className="text-xs text-slate-500">Distance: {del.distance} km</p>
                        {del.status === 'Confirmed' ? (
                          <p className="text-base font-extrabold text-forest-700 mt-0.5">
                            Finalized (Demo): ₹{del.compensation}
                          </p>
                        ) : (
                          <p className="text-sm font-bold text-accent-600 mt-0.5">
                            Est. (Demo): ₹{del.estimatedCompensation}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          Calculated after NGO confirmation
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {del.status === 'Assigned' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(del._id, 'Picked Up')}
                              className="flex-1 py-2 px-3 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold"
                            >
                              Mark Picked Up
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(del._id, 'Cancelled')}
                              className="py-2 px-3 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {del.status === 'Picked Up' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(del._id, 'Delivered')}
                            className="w-full py-2 px-3 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold"
                          >
                            Mark Delivered
                          </button>
                        )}
                        {del.status === 'Delivered' && (
                          <span className="text-xs font-medium text-indigo-700 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            Awaiting NGO confirmation
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Donation Details Modal */}
      {selectedDonation && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-forest-800">{selectedDonation.foodName}</h3>
                <p className="text-xs font-medium text-accent-600">{selectedDonation.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDonation(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">{selectedDonation.description}</p>
            <div className="bg-forest-50 rounded-2xl p-4 space-y-2 text-xs text-slate-700">
              <p>
                <strong>Restaurant:</strong>{' '}
                {selectedDonation.restaurant?.organizationName || selectedDonation.restaurant?.name}
              </p>
              <p>
                <strong>Pickup Address:</strong> {selectedDonation.pickupAddress}
              </p>
              <p>
                <strong>Pickup Window:</strong> {selectedDonation.availablePickupTime}
              </p>
              <p>
                <strong>Quantity & Meals:</strong> {selectedDonation.quantity} (
                {selectedDonation.mealsCount} meals)
              </p>
              <p>
                <strong>Prepared At:</strong> {formatDateTime(selectedDonation.preparationTime)}
              </p>
              <p>
                <strong>Consume Before:</strong> {formatDateTime(selectedDonation.consumeBefore)}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDonation(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const item = selectedDonation;
                  setSelectedDonation(null);
                  openAcceptModal(item);
                }}
                className="px-5 py-2 rounded-xl bg-accent-600 text-white text-xs font-semibold"
              >
                Accept Delivery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accept Delivery Modal */}
      {acceptTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-forest-800">Accept Delivery Assignment</h3>
                <p className="text-xs text-slate-500 mt-0.5">{acceptTarget.foodName}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAcceptTarget(null);
                  setModalError('');
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <AlertMessage type="error" message={modalError} onClose={() => setModalError('')} />

            {verifiedNgos.length === 0 ? (
              <AlertMessage
                type="error"
                message="No verified NGOs are currently available. Only verified NGOs can receive donations."
              />
            ) : (
              <form onSubmit={handleAcceptDelivery} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-forest-50 border border-forest-100 text-xs space-y-1">
                  <p>
                    <strong>Pickup:</strong>{' '}
                    {acceptTarget.restaurant?.organizationName || acceptTarget.restaurant?.name} —{' '}
                    {acceptTarget.pickupAddress}
                  </p>
                  <p>
                    <strong>Meals:</strong> {acceptTarget.mealsCount} ({acceptTarget.quantity})
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Verified NGO Destination *
                  </label>
                  <select
                    value={selectedNgoId}
                    onChange={(e) => setSelectedNgoId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  >
                    {verifiedNgos.map((ngo) => (
                      <option key={ngo._id} value={ngo._id}>
                        {ngo.organizationName || ngo.name} — {ngo.address}
                        {ngo.openRequests?.length
                          ? ` (${ngo.openRequests.length} open request)`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Estimated Route Distance (km) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="500"
                    required
                    value={distance}
                    onChange={(e) => setDistance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-accent-50 border border-accent-100 space-y-1">
                  <p className="text-xs font-bold text-accent-700">
                    Estimated Demo Compensation: ₹{estimatedComp}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Formula: ₹{rates.baseCompensation} base + ({distance || 0} km × ₹
                    {rates.perKmRate}/km). Finalized as a demo financial record after NGO confirms
                    delivery.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAcceptTarget(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {submitting ? 'Assigning...' : 'Confirm & Accept Delivery'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteerDashboard;
