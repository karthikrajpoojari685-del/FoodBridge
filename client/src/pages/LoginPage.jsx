import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';
import { getDashboardPathByRole } from '../utils/constants';
import AlertMessage from '../components/AlertMessage';

const DEMO_ACCOUNTS = [
  { label: 'Restaurant', email: 'restaurant@foodbridge.org', password: 'Password123!' },
  { label: 'Volunteer', email: 'volunteer@foodbridge.org', password: 'Password123!' },
  { label: 'Verified NGO', email: 'ngo@foodbridge.org', password: 'Password123!' },
  { label: 'Admin', email: 'admin@foodbridge.org', password: 'Password123!' }
];

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmitting(true);
      const user = await login(email.trim(), password);
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-forest-100 shadow-sm p-8 space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-forest-50 text-forest-600 flex items-center justify-center mx-auto border border-forest-100">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-forest-800 pt-2">Welcome Back</h1>
          <p className="text-sm text-slate-600">Sign in to access your FoodBridge portal</p>
        </div>

        <AlertMessage type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.org"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-forest-500 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credentials Helper */}
        <div className="bg-forest-50 rounded-2xl p-4 border border-forest-100 space-y-2.5">
          <p className="text-xs font-bold text-forest-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent-600" />
            Seeded Demo Credentials (click to fill)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => fillDemo(acc)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-forest-200 text-xs font-medium text-forest-700 hover:border-accent-500 hover:text-accent-600 transition-colors text-left"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-accent-600 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
