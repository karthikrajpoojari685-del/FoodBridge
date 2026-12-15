import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Building2,
  Check,
  IndianRupee,
  Package,
  Settings,
  ShieldAlert,
  Truck,
  Users,
  UtensilsCrossed,
  X
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/constants';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

const PIE_COLORS = ['#1B4332', '#2D6A4F', '#EA580C', '#F97316', '#55AC7F', '#94A3B8'];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [compensations, setCompensations] = useState([]);
  const [ratesForm, setRatesForm] = useState({ baseCompensation: 50, perKmRate: 12 });
  const [roleFilter, setRoleFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [savingRates, setSavingRates] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    try {
      setLoading(true);
      const [dashRes, usersRes, donRes, delRes, compRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/donations'),
        api.get('/admin/deliveries'),
        api.get('/admin/compensation')
      ]);

      setStats(dashRes.data.stats);
      setCharts(dashRes.data.charts);
      if (dashRes.data.rates) {
        setRatesForm({
          baseCompensation: dashRes.data.rates.baseCompensation,
          perKmRate: dashRes.data.rates.perKmRate
        });
      }
      setUsers(usersRes.data.users || []);
      setDonations(donRes.data.donations || []);
      setDeliveries(delRes.data.deliveries || []);
      setCompensations(compRes.data.compensations || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin analytics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleVerifyUser = async (userId, verificationStatus) => {
    setError('');
    setSuccess('');
    try {
      await api.put(`/admin/users/${userId}/verify`, { verificationStatus });
      setSuccess(`User verification updated to "${verificationStatus}".`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update user verification.'));
    }
  };

  const handleMarkPaid = async (compId) => {
    setError('');
    setSuccess('');
    try {
      await api.put(`/admin/compensation/${compId}/pay`);
      setSuccess('Demo compensation record marked as Paid (simulated).');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to mark compensation as paid.'));
    }
  };

  const handleSaveRates = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setSavingRates(true);
      await api.put('/admin/config', {
        baseCompensation: Number(ratesForm.baseCompensation),
        perKmRate: Number(ratesForm.perKmRate)
      });
      setSuccess('Volunteer compensation formula rates updated.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save compensation rates.'));
    } finally {
      setSavingRates(false);
    }
  };

  const filteredUsers =
    roleFilter === 'all' ? users : users.filter((u) => u.role === roleFilter);

  if (loading && !stats) {
    return <LoadingSpinner label="Loading Admin Analytics..." />;
  }

  return (
    <div className="space-y-6">
      <AlertMessage type="error" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {/* 9 Required KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            subtitle={`${stats.pendingVerifications} pending reviews`}
            icon={Users}
          />
          <StatCard
            title="Restaurants"
            value={stats.totalRestaurants}
            subtitle="Registered food partners"
            icon={Building2}
          />
          <StatCard
            title="Volunteers"
            value={stats.totalVolunteers}
            subtitle="Delivery partners"
            icon={Truck}
          />
          <StatCard
            title="NGOs"
            value={stats.totalNgos}
            subtitle="Community recipients"
            icon={Building2}
            accent="orange"
          />
          <StatCard
            title="Total Donations"
            value={stats.totalDonations}
            subtitle={`${stats.availableDonations} available now`}
            icon={Package}
          />
          <StatCard
            title="Available Donations"
            value={stats.availableDonations}
            subtitle="Unexpired & open"
            icon={Package}
            accent="orange"
          />
          <StatCard
            title="Completed Deliveries"
            value={stats.completedDeliveries}
            subtitle="NGO confirmed"
            icon={Truck}
          />
          <StatCard
            title="Meals Rescued"
            value={stats.totalMealsRescued.toLocaleString()}
            subtitle="Confirmed servings"
            icon={UtensilsCrossed}
            accent="orange"
          />
          <StatCard
            title="Volunteer Comp (Demo)"
            value={`₹${stats.totalVolunteerCompensation.toLocaleString()}`}
            subtitle={`Paid ₹${stats.paidCompensation} • Pending ₹${stats.pendingCompensation}`}
            icon={IndianRupee}
          />
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-forest-200 pb-3">
        {[
          { id: 'overview', label: 'Analytics & Charts' },
          {
            id: 'users',
            label: `Users & Verifications (${stats?.pendingVerifications || 0} pending)`
          },
          { id: 'donations', label: `Food Donations (${donations.length})` },
          { id: 'deliveries', label: `Deliveries (${deliveries.length})` },
          { id: 'compensation', label: `Compensation & Rates (${compensations.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-forest-600 text-white'
                : 'bg-white text-forest-700 border border-forest-200 hover:bg-forest-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Charts (Recharts) */}
      {activeTab === 'overview' && charts && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-forest-100 p-6 shadow-sm">
            <h3 className="font-bold text-forest-800 mb-1">Donations & Meals by Category</h3>
            <p className="text-xs text-slate-500 mb-4">Live aggregation from MongoDB</p>
            <div className="h-72">
              {charts.donationsByCategory.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  No donation records yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.donationsByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="donations" name="Donations" fill="#1B4332" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="meals" name="Meals" fill="#EA580C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-forest-100 p-6 shadow-sm">
            <h3 className="font-bold text-forest-800 mb-1">Delivery Status Distribution</h3>
            <p className="text-xs text-slate-500 mb-4">Assigned, Picked Up, Delivered & Confirmed</p>
            <div className="h-72">
              {charts.deliveriesByStatus.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  No delivery records yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.deliveriesByStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {charts.deliveriesByStatus.map((entry, idx) => (
                        <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Users & Verification */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['all', 'ngo', 'restaurant', 'volunteer', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                    roleFilter === r
                      ? 'bg-forest-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <ShieldAlert className="w-4 h-4 text-accent-600" />
              Approve or reject NGO & Restaurant accounts
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">User / Organization</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Contact & Address</th>
                    <th className="px-5 py-3.5">Verification</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                        No users match this role filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-forest-50/40">
                      <td className="px-5 py-4">
                        <p className="font-bold text-forest-800">
                          {u.organizationName || u.name}
                        </p>
                        <p className="text-xs text-slate-500">{u.name} • {u.email}</p>
                      </td>
                      <td className="px-5 py-4 capitalize font-semibold text-xs text-slate-700">
                        {u.role}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        <p>{u.phone}</p>
                        <p className="truncate max-w-xs">{u.address}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={u.verificationStatus} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        {(u.role === 'ngo' || u.role === 'restaurant') && (
                          <div className="inline-flex gap-2">
                            {u.verificationStatus !== 'verified' && (
                              <button
                                type="button"
                                onClick={() => handleVerifyUser(u._id, 'verified')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                            )}
                            {u.verificationStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => handleVerifyUser(u._id, 'rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Food Donations */}
      {activeTab === 'donations' && (
        <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Food Item</th>
                  <th className="px-5 py-3.5">Restaurant</th>
                  <th className="px-5 py-3.5">Category & Meals</th>
                  <th className="px-5 py-3.5">Consume Before</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donations.map((d) => (
                  <tr key={d._id}>
                    <td className="px-5 py-4 font-bold text-forest-800">{d.foodName}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {d.restaurant?.organizationName || d.restaurant?.name}
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className="font-semibold">{d.mealsCount} meals</span> ({d.category})
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {formatDateTime(d.consumeBefore)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deliveries */}
      {activeTab === 'deliveries' && (
        <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Donation</th>
                  <th className="px-5 py-3.5">Volunteer</th>
                  <th className="px-5 py-3.5">Verified NGO</th>
                  <th className="px-5 py-3.5">Distance</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Comp (Demo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deliveries.map((del) => (
                  <tr key={del._id}>
                    <td className="px-5 py-4 font-semibold text-forest-800">
                      {del.donation?.foodName || 'Removed Donation'}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">{del.volunteer?.name}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {del.ngo?.organizationName || del.ngo?.name}
                    </td>
                    <td className="px-5 py-4 text-xs">{del.distance} km</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={del.status} />
                    </td>
                    <td className="px-5 py-4 font-semibold text-forest-700">
                      {del.compensation > 0 ? `₹${del.compensation}` : 'Pending confirm'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Compensation & Rates */}
      {activeTab === 'compensation' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Rate Configuration */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-forest-100 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-forest-800 font-bold">
              <Settings className="w-5 h-5 text-accent-600" />
              Configure Compensation Rates
            </div>
            <p className="text-xs text-slate-600">
              Formula: <strong>Base + (Distance km × Per-km Rate)</strong>. Applied when an NGO
              confirms delivery completion.
            </p>
            <form onSubmit={handleSaveRates} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Base Compensation (₹ Demo)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={ratesForm.baseCompensation}
                  onChange={(e) =>
                    setRatesForm((p) => ({ ...p, baseCompensation: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Per-Kilometre Rate (₹ / km Demo)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={ratesForm.perKmRate}
                  onChange={(e) => setRatesForm((p) => ({ ...p, perKmRate: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-forest-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingRates}
                className="w-full py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {savingRates ? 'Updating...' : 'Save Compensation Rates'}
              </button>
            </form>
          </div>

          {/* Demo Compensation Ledger */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-forest-800">
                Volunteer Compensation Records (Demo Ledger)
              </h3>
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                Simulated Payouts Only
              </span>
            </div>
            {compensations.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No compensation records generated yet. Records appear after NGOs confirm deliveries.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-forest-50 text-forest-800 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Volunteer</th>
                      <th className="px-5 py-3.5">Delivery</th>
                      <th className="px-5 py-3.5">Breakdown</th>
                      <th className="px-5 py-3.5">Total (Demo)</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {compensations.map((c) => (
                      <tr key={c._id}>
                        <td className="px-5 py-4 font-semibold text-forest-800">
                          {c.volunteer?.name}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          {c.delivery?.donation?.foodName || 'Delivery'}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500">
                          ₹{c.baseAmount} + ₹{c.distanceAmount}
                        </td>
                        <td className="px-5 py-4 font-bold text-forest-700">₹{c.totalAmount}</td>
                        <td className="px-5 py-4">
                          <StatusBadge status={c.paymentStatus} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          {c.paymentStatus === 'pending' ? (
                            <button
                              type="button"
                              onClick={() => handleMarkPaid(c._id)}
                              className="px-3 py-1.5 rounded-lg bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold"
                            >
                              Mark Demo Paid
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {formatDateTime(c.paidAt)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
