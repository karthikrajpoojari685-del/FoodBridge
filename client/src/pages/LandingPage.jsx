import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  HandHeart,
  HeartHandshake,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Truck,
  Users,
  UtensilsCrossed
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { FOOD_CATEGORIES, getDashboardPathByRole } from '../utils/constants';
import StatCard from '../components/StatCard';
import DonationCard from '../components/DonationCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Restaurants List Surplus',
    description:
      'Partner restaurants post safe, unexpired surplus food with preparation and consume-before timestamps.',
    icon: UtensilsCrossed
  },
  {
    step: '02',
    title: 'Volunteers Accept & Deliver',
    description:
      'Verified volunteer drivers claim available pickups atomically and route food to verified NGOs.',
    icon: Truck
  },
  {
    step: '03',
    title: 'Verified NGOs Confirm',
    description:
      'Approved community NGOs receive incoming deliveries and confirm food quality and quantity.',
    icon: PackageCheck
  },
  {
    step: '04',
    title: 'Impact & Rewards Tracked',
    description:
      'Rescued meals are counted live and demo volunteer distance compensation is automatically calculated.',
    icon: CheckCircle2
  }
];

const LandingPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { hash } = useLocation();
  const [stats, setStats] = useState(null);
  const [donations, setDonations] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchLandingData = async () => {
      try {
        setLoading(true);
        const [statsRes, donationsRes] = await Promise.all([
          api.get('/public/stats'),
          api.get('/donations?status=available&limit=6')
        ]);
        if (!active) return;
        setStats(statsRes.data.stats);
        setDonations(donationsRes.data.donations || []);
      } catch (err) {
        if (!active) return;
        setError(extractErrorMessage(err, 'Unable to load live platform data.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchLandingData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  const filteredDonations =
    selectedCategory === 'All'
      ? donations
      : donations.filter((d) => d.category === selectedCategory);

  const donatePath =
    isAuthenticated && user?.role === 'restaurant'
      ? '/dashboard/restaurant'
      : '/register?role=restaurant';

  const volunteerPath =
    isAuthenticated && user?.role === 'volunteer'
      ? '/dashboard/volunteer'
      : '/register?role=volunteer';

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 text-white">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-forest-800/70 border border-forest-400/30 text-xs font-semibold text-forest-100">
              <Leaf className="w-4 h-4 text-accent-500" />
              Community Surplus Food Redistribution Network
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Rescuing Food. <span className="text-accent-500">Restoring Hope.</span>
            </h1>

            <p className="text-base sm:text-lg text-forest-100 max-w-2xl leading-relaxed">
              FoodBridge bridges the gap between restaurants with safe surplus meals, dedicated
              volunteer couriers, and verified NGOs serving communities in need.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={donatePath}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white font-semibold shadow-lg shadow-black/15 transition-all"
              >
                Donate Food
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={volunteerPath}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-forest-700 hover:bg-forest-50 font-semibold shadow-sm transition-all"
              >
                Become a Volunteer
              </Link>
              {isAuthenticated && (
                <Link
                  to={getDashboardPathByRole(user.role)}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-forest-300/50 text-white hover:bg-forest-600/50 font-medium transition-all"
                >
                  Open My Dashboard
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/95 text-slate-800 rounded-3xl p-6 shadow-2xl border border-forest-100 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-forest-600">
                    Live Network Snapshot
                  </p>
                  <p className="text-sm text-slate-500">Real-time database telemetry</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>

              {stats ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-forest-50 border border-forest-100">
                    <p className="text-xs font-medium text-slate-500">Meals Rescued</p>
                    <p className="text-2xl font-extrabold text-forest-700 mt-1">
                      {stats.totalMealsRescued.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-accent-50 border border-accent-100">
                    <p className="text-xs font-medium text-slate-500">Available Now</p>
                    <p className="text-2xl font-extrabold text-accent-600 mt-1">
                      {stats.availableDonations}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-forest-50 border border-forest-100">
                    <p className="text-xs font-medium text-slate-500">Verified NGOs</p>
                    <p className="text-2xl font-extrabold text-forest-700 mt-1">
                      {stats.verifiedNgos}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-forest-50 border border-forest-100">
                    <p className="text-xs font-medium text-slate-500">Volunteers</p>
                    <p className="text-2xl font-extrabold text-forest-700 mt-1">
                      {stats.activeVolunteers}
                    </p>
                  </div>
                </div>
              ) : error ? (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 text-center">
                  Live metrics are temporarily unavailable.
                </div>
              ) : (
                <LoadingSpinner label="Loading live metrics..." />
              )}

              <Link
                to="/foundation"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-forest-600 text-white hover:bg-forest-700 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <HeartHandshake className="w-5 h-5 text-accent-500" />
                  <div>
                    <p className="text-sm font-semibold">Foundation Funding Module</p>
                    <p className="text-[11px] text-forest-200">
                      Simulated demo contributions supported
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Impact Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        {error && <AlertMessage type="error" message={error} className="mb-6" />}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Meals Rescued"
              value={stats.totalMealsRescued.toLocaleString()}
              subtitle="Confirmed safe deliveries"
              icon={UtensilsCrossed}
              accent="orange"
            />
            <StatCard
              title="Completed Deliveries"
              value={stats.completedDeliveries}
              subtitle={`${stats.totalDonations} total donations posted`}
              icon={PackageCheck}
            />
            <StatCard
              title="Verified NGO Partners"
              value={stats.verifiedNgos}
              subtitle={`${stats.partnerRestaurants} partner restaurants`}
              icon={Building2}
            />
            <StatCard
              title="Active Volunteers"
              value={stats.activeVolunteers}
              subtitle={`Demo fund: ₹${stats.totalContributions.toLocaleString()}`}
              icon={Users}
              accent="orange"
            />
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-accent-600">
            Simple & Accountable Workflow
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-forest-800">How FoodBridge Works</h2>
          <p className="mt-3 text-slate-600">
            Every meal travels through a verified, timestamped chain of custody from restaurant
            kitchen to community dining table.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-forest-100 shadow-sm hover:shadow-md transition-shadow relative"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-forest-50 text-forest-600 flex items-center justify-center border border-forest-100">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-2xl font-black text-forest-100">{item.step}</span>
                </div>
                <h3 className="text-lg font-bold text-forest-800">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Available Food Donations */}
      <section id="donations" className="bg-white border-y border-forest-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-accent-600">
                Ready for Pickup
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-forest-800">
                Available Food Donations
              </h2>
              <p className="mt-1 text-slate-600 text-sm">
                Unexpired surplus donations currently open for volunteer pickup and delivery.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {['All', ...FOOD_CATEGORIES].map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    selectedCategory === category
                      ? 'bg-forest-600 text-white'
                      : 'bg-forest-50 text-forest-700 hover:bg-forest-100'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Fetching available donations..." />
          ) : filteredDonations.length === 0 ? (
            <div className="bg-forest-50 rounded-2xl border border-forest-100 p-10 text-center">
              <p className="text-forest-800 font-semibold">
                No available donations match this category right now.
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Restaurants can post surplus meals anytime, and expired items are automatically
                filtered out.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDonations.map((donation) => (
                <DonationCard
                  key={donation._id}
                  donation={donation}
                  actionSlot={
                    <Link
                      to={
                        isAuthenticated
                          ? getDashboardPathByRole(user.role)
                          : '/login'
                      }
                      className="block w-full text-center py-2 px-4 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold transition-colors"
                    >
                      {isAuthenticated ? 'Open Dashboard to Act' : 'Sign In to Claim'}
                    </Link>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* About FoodBridge */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-forest-800 text-white rounded-3xl p-8 sm:p-12 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent-500">
              <HandHeart className="w-4 h-4" />
              About FoodBridge
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Built for Safe, Transparent & Zero-Waste Food Rescue
            </h2>
            <p className="text-forest-200 leading-relaxed text-sm sm:text-base">
              Every day, quality surplus food goes to waste while shelters struggle to meet meal
              targets. FoodBridge enforces strict preparation and consume-before validation, atomic
              volunteer assignment to prevent duplicate pickups, and admin-verified NGO routing.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/register?role=ngo"
                className="px-5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-semibold transition-colors"
              >
                Register Your NGO
              </Link>
              <Link
                to="/foundation"
                className="px-5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white text-sm font-semibold border border-forest-500 transition-colors"
              >
                Explore Demo Foundation
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                title: 'Food Safety First',
                desc: 'Only unexpired food with valid preparation and consume-before timestamps can be listed or accepted.'
              },
              {
                title: 'Atomic Assignment',
                desc: 'Database-level atomic updates guarantee two volunteers can never double-claim the same donation.'
              },
              {
                title: 'Verified NGO Routing',
                desc: 'Administrators review NGOs before they become eligible to receive community food deliveries.'
              },
              {
                title: 'Fair Demo Incentives',
                desc: 'Volunteer compensation (Base + km × rate) is calculated only after NGO delivery confirmation.'
              }
            ].map((card) => (
              <div
                key={card.title}
                className="bg-forest-700/70 border border-forest-600 rounded-2xl p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-accent-500 font-bold text-sm">
                  <ShieldCheck className="w-4 h-4" />
                  {card.title}
                </div>
                <p className="text-xs text-forest-200 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
