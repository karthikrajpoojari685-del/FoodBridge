import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';
import { getDashboardPathByRole } from '../utils/constants';
import AlertMessage from '../components/AlertMessage';

const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const initialRole = ['restaurant', 'volunteer', 'ngo'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'restaurant';

  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    email: '',
    phone: '',
    role: initialRole,
    address: '',
    password: '',
    confirmPassword: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const user = await register({
        name: form.name.trim(),
        organizationName: form.organizationName.trim() || undefined,
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        address: form.address.trim(),
        password: form.password
      });
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-forest-100 shadow-sm p-8 space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-forest-50 text-forest-600 flex items-center justify-center mx-auto border border-forest-100">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-forest-800 pt-2">Create Your Account</h1>
          <p className="text-sm text-slate-600">
            Join FoodBridge as a Restaurant, Volunteer, or NGO Partner
          </p>
        </div>

        <AlertMessage type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">I am registering as</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'restaurant', label: 'Restaurant' },
                { value: 'volunteer', label: 'Volunteer' },
                { value: 'ngo', label: 'NGO' }
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: option.value }))}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    form.role === option.value
                      ? 'bg-forest-600 text-white border-forest-600'
                      : 'bg-forest-50 text-forest-700 border-forest-200 hover:bg-forest-100'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Contact Name *
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Jane Doe"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>

            {form.role !== 'volunteer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {form.role === 'restaurant' ? 'Restaurant Name' : 'NGO Organization Name'}
                </label>
                <input
                  type="text"
                  name="organizationName"
                  value={form.organizationName}
                  onChange={handleChange}
                  placeholder={form.role === 'restaurant' ? 'Green Leaf Bistro' : 'Hope Shelter NGO'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="contact@org.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Address *</label>
            <input
              type="text"
              name="address"
              value={form.address}
              onChange={handleChange}
              required
              placeholder="Street, Area, City"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password *
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                placeholder="Min 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password *
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                placeholder="Repeat password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
              />
            </div>
          </div>

          {form.role === 'ngo' && (
            <AlertMessage
              type="info"
              message="Note: New NGOs require Admin verification before they become eligible to receive assigned food deliveries."
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:underline">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
