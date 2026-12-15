import { useEffect, useState } from 'react';
import {
  Edit3,
  Package,
  PlusCircle,
  Trash2,
  Truck,
  UtensilsCrossed,
  X,
  Upload
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import {
  FOOD_CATEGORIES,
  formatDateTime,
  resolveImageUrl,
  toDateTimeLocalInput
} from '../utils/constants';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

const getInitialForm = (defaultAddress = '') => {
  const now = new Date();
  const sixHoursLater = new Date(now.getTime() + 6 * 3600 * 1000);
  return {
    foodName: '',
    description: '',
    category: FOOD_CATEGORIES[0],
    quantity: '',
    mealsCount: 10,
    foodType: 'veg',
    image: '',
    pickupAddress: defaultAddress,
    availablePickupTime: 'Today, 4:00 PM - 7:00 PM',
    preparationTime: toDateTimeLocalInput(now),
    consumeBefore: toDateTimeLocalInput(sixHoursLater)
  };
};

const RestaurantDashboard = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => getInitialForm(user?.address || ''));
  const [imageFile, setImageFile] = useState(null);

  const loadMyDonations = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/donations/mine');
      setDonations(data.donations || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your donations.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyDonations();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(getInitialForm(user?.address || ''));
    setImageFile(null);
    setShowForm(true);
    setError('');
  };

  const openEditForm = (donation) => {
    setEditingId(donation._id);
    setForm({
      foodName: donation.foodName,
      description: donation.description,
      category: donation.category,
      quantity: donation.quantity,
      mealsCount: donation.mealsCount,
      foodType: donation.foodType,
      image: donation.image || '',
      pickupAddress: donation.pickupAddress,
      availablePickupTime: donation.availablePickupTime,
      preparationTime: toDateTimeLocalInput(donation.preparationTime),
      consumeBefore: toDateTimeLocalInput(donation.consumeBefore)
    });
    setImageFile(null);
    setShowForm(true);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const prepDate = new Date(form.preparationTime);
    const consumeDate = new Date(form.consumeBefore);
    const now = new Date();

    if (consumeDate <= prepDate) {
      setError('Consume-before timestamp must be after preparation timestamp.');
      return;
    }
    if (consumeDate <= now) {
      setError('Only safe, unexpired food donations are allowed (consume-before must be in the future).');
      return;
    }

    try {
      setSubmitting(true);
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (key === 'preparationTime' || key === 'consumeBefore') {
          payload.append(key, new Date(val).toISOString());
        } else {
          payload.append(key, val);
        }
      });
      if (imageFile) {
        payload.append('imageFile', imageFile);
      }

      if (editingId) {
        await api.put(`/donations/${editingId}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccess('Food donation updated successfully.');
      } else {
        await api.post('/donations', payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccess('Food donation created and listed for volunteers.');
      }

      setShowForm(false);
      setEditingId(null);
      setImageFile(null);
      await loadMyDonations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to save food donation.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setSuccess('');
    try {
      await api.delete(`/donations/${id}`);
      setSuccess('Unassigned donation deleted.');
      await loadMyDonations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete donation.'));
    }
  };

  const availableCount = donations.filter((d) => d.status === 'available').length;
  const activeDeliveries = donations.filter((d) =>
    ['assigned', 'picked_up', 'delivered'].includes(d.status)
  ).length;
  const confirmedMeals = donations
    .filter((d) => d.status === 'confirmed')
    .reduce((acc, d) => acc + (d.mealsCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Donations"
          value={donations.length}
          subtitle="Posted by your kitchen"
          icon={Package}
        />
        <StatCard
          title="Available Now"
          value={availableCount}
          subtitle="Open for volunteer pickup"
          icon={UtensilsCrossed}
          accent="orange"
        />
        <StatCard
          title="In Transit"
          value={activeDeliveries}
          subtitle="Assigned or delivered"
          icon={Truck}
        />
        <StatCard
          title="Meals Confirmed"
          value={confirmedMeals}
          subtitle="Received by verified NGOs"
          icon={UtensilsCrossed}
          accent="orange"
        />
      </div>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-forest-800">My Food Donations</h2>
          <p className="text-sm text-slate-600">
            Create, edit, or track surplus food donations from pickup to NGO confirmation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Create Food Donation
        </button>
      </div>

      {/* Create/Edit Donation Form Panel */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-forest-200 shadow-md p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-lg font-bold text-forest-800">
              {editingId ? 'Edit Food Donation' : 'New Surplus Food Donation'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.foodName}
                  onChange={(e) => setForm((p) => ({ ...p, foodName: e.target.value }))}
                  placeholder="e.g. Vegetable Biryani Trays"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Food Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-forest-500 focus:outline-none"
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
                  Veg / Non-Veg *
                </label>
                <select
                  value={form.foodType}
                  onChange={(e) => setForm((p) => ({ ...p, foodType: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-forest-500 focus:outline-none"
                >
                  <option value="veg">Vegetarian (Veg)</option>
                  <option value="non-veg">Non-Vegetarian (Non-Veg)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="text"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                  placeholder="e.g. 15 kg or 25 boxes"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Number of Meals *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.mealsCount}
                  onChange={(e) => setForm((p) => ({ ...p, mealsCount: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Pickup Time *
                </label>
                <input
                  type="text"
                  required
                  value={form.availablePickupTime}
                  onChange={(e) => setForm((p) => ({ ...p, availablePickupTime: e.target.value }))}
                  placeholder="Today, 5:00 PM - 8:00 PM"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preparation Timestamp *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.preparationTime}
                  onChange={(e) => setForm((p) => ({ ...p, preparationTime: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Consume-Before Timestamp *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.consumeBefore}
                  onChange={(e) => setForm((p) => ({ ...p, consumeBefore: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pickup Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.pickupAddress}
                  onChange={(e) => setForm((p) => ({ ...p, pickupAddress: e.target.value }))}
                  placeholder="Full street address"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Food Image URL (optional)
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or Upload Food Image (JPEG/PNG/WEBP, max 3MB)
                </label>
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-forest-300 bg-forest-50 text-xs font-medium text-forest-700 cursor-pointer hover:bg-forest-100">
                  <Upload className="w-4 h-4" />
                  <span className="truncate">
                    {imageFile ? imageFile.name : 'Choose an image file...'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Food Description & Packaging Details *
              </label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe ingredients, allergens, and how the food is packed."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {submitting
                  ? 'Saving...'
                  : editingId
                  ? 'Update Donation'
                  : 'Publish Donation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Donations List */}
      {loading ? (
        <LoadingSpinner label="Loading your food donations..." />
      ) : donations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-forest-100 p-10 text-center space-y-3">
          <p className="font-bold text-forest-800">No food donations created yet</p>
          <p className="text-sm text-slate-600">
            Click &ldquo;Create Food Donation&rdquo; above to list surplus meals for volunteers and
            verified NGOs.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Food Item</th>
                  <th className="px-5 py-3.5">Qty / Meals</th>
                  <th className="px-5 py-3.5">Consume Before</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Delivery Partner / NGO</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donations.map((d) => {
                  const canEdit = d.status === 'available';
                  const canDelete = ['available', 'expired', 'cancelled'].includes(d.status);
                  return (
                    <tr key={d._id} className="hover:bg-forest-50/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(d.image)}
                            alt={d.foodName}
                            className="w-12 h-12 rounded-xl object-cover shrink-0 bg-forest-100"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';
                            }}
                          />
                          <div>
                            <p className="font-bold text-forest-800">{d.foodName}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-slate-500">{d.category}</span>
                              <StatusBadge status={d.foodType} />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{d.mealsCount} meals</p>
                        <p className="text-xs text-slate-500">{d.quantity}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        <p>{formatDateTime(d.consumeBefore)}</p>
                        <p className="text-slate-400">Pickup: {d.availablePickupTime}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {d.delivery ? (
                          <div className="space-y-0.5">
                            <p className="font-semibold text-forest-800">
                              Vol: {d.delivery.volunteer?.name || 'Assigned'}
                            </p>
                            <p className="text-slate-600">
                              NGO: {d.delivery.ngo?.organizationName || d.delivery.ngo?.name}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Awaiting volunteer</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => openEditForm(d)}
                            title={canEdit ? 'Edit donation' : 'Only available donations can be edited'}
                            className="p-2 rounded-lg border border-slate-200 text-forest-700 hover:bg-forest-50 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!canDelete}
                            onClick={() => handleDelete(d._id)}
                            title={
                              canDelete
                                ? 'Delete unassigned donation'
                                : 'Assigned donations cannot be deleted'
                            }
                            className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantDashboard;
