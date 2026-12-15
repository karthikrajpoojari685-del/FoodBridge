import { useEffect, useState } from 'react';
import { HeartHandshake, Info, IndianRupee, CheckCircle2 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { FOUNDATION_PURPOSES, formatDateTime } from '../utils/constants';
import StatCard from '../components/StatCard';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

const FoundationPage = () => {
  const [contributions, setContributions] = useState([]);
  const [totalContributions, setTotalContributions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    foundationName: '',
    amount: 1000,
    purpose: FOUNDATION_PURPOSES[0]
  });

  const loadContributions = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/foundation/contributions');
      setContributions(data.contributions || []);
      setTotalContributions(data.totalContributions || 0);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch foundation contributions.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContributions();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.foundationName.trim() || Number(form.amount) < 1) {
      setError('Please enter a contributor/foundation name and a valid amount.');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/foundation/contributions', {
        foundationName: form.foundationName.trim(),
        amount: Number(form.amount),
        purpose: form.purpose
      });
      setSuccess('Simulated demonstration contribution recorded successfully (no real money transferred).');
      setForm((prev) => ({ ...prev, foundationName: '' }));
      await loadContributions();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to record contribution.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-forest-700 to-forest-600 rounded-3xl p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-800/70 text-xs font-semibold text-accent-500 border border-forest-500">
            <HeartHandshake className="w-4 h-4" />
            Demonstration Funding Module
          </div>
          <h1 className="text-3xl font-extrabold">FoodBridge Foundation Support</h1>
          <p className="text-forest-100 text-sm leading-relaxed">
            Simulate philanthropic contributions that sustain volunteer delivery incentives,
            food-safe packaging, and emergency meal drives.
          </p>
        </div>
        <div className="bg-white text-forest-800 rounded-2xl p-5 min-w-[240px] shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Simulated Contributions
          </p>
          <p className="text-3xl font-extrabold text-forest-700 mt-1">
            ₹{totalContributions.toLocaleString()}
          </p>
          <p className="text-[11px] text-accent-600 font-semibold mt-1">
            Demo records only • No real transactions
          </p>
        </div>
      </div>

      {/* Prominent Demo Disclaimer */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
        <Info className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
        <div>
          <span className="font-bold">Demonstration Notice:</span> All contributions recorded on
          this page are <span className="underline">simulated demonstration records only</span>. No
          payment gateway is connected and no real money is collected or transferred.
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-forest-100 p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-forest-800">Record Simulated Contribution</h2>

          <AlertMessage type="error" message={error} onClose={() => setError('')} />
          <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Foundation / Supporter Name *
              </label>
              <input
                type="text"
                value={form.foundationName}
                onChange={(e) => setForm((p) => ({ ...p, foundationName: e.target.value }))}
                placeholder="e.g. Horizon Community Foundation"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Simulated Amount (INR Demo) *
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2.5">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, amount: amt }))}
                    className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                      Number(form.amount) === amt
                        ? 'bg-forest-600 text-white border-forest-600'
                        : 'bg-forest-50 text-forest-700 border-forest-200 hover:bg-forest-100'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min={1}
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Funding Purpose *
              </label>
              <select
                value={form.purpose}
                onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm bg-white"
              >
                {FOUNDATION_PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {submitting ? 'Recording Demo Entry...' : 'Record Demo Contribution'}
            </button>
          </form>
        </div>

        {/* History */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <StatCard
              title="Total Contributions (Demo)"
              value={`₹${totalContributions.toLocaleString()}`}
              subtitle="Aggregated from MongoDB"
              icon={IndianRupee}
              accent="orange"
            />
            <StatCard
              title="Recorded Entries"
              value={contributions.length}
              subtitle="100% simulated records"
              icon={CheckCircle2}
            />
          </div>

          <div className="bg-white rounded-2xl border border-forest-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-forest-800">Contribution History (Demonstration Records)</h3>
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                Simulated Only
              </span>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading contribution history..." />
            ) : contributions.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No demonstration contributions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {contributions.map((item) => (
                  <div
                    key={item._id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-forest-50/40"
                  >
                    <div>
                      <p className="font-semibold text-forest-800">{item.foundationName}</p>
                      <p className="text-xs text-slate-600">{item.purpose}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="text-base font-extrabold text-forest-700">
                        ₹{Number(item.amount).toLocaleString()}
                      </span>
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                        {item.status || 'Simulated (Demo)'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoundationPage;
