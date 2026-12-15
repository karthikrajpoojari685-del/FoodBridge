import { Link } from 'react-router-dom';
import { Leaf, HeartHandshake, ShieldCheck } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-forest-800 text-forest-100 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-forest-600 text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold text-white">
              Food<span className="text-accent-500">Bridge</span>
            </span>
          </div>
          <p className="text-sm font-semibold text-accent-500">Rescuing Food. Restoring Hope.</p>
          <p className="text-sm text-forest-200 max-w-md leading-relaxed">
            Connecting restaurants with safe, unexpired surplus food to verified NGOs through
            dedicated volunteer delivery partners.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white mb-3">Platform</h4>
          <ul className="space-y-2 text-sm text-forest-200">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link to="/#how-it-works" className="hover:text-white transition-colors">
                How It Works
              </Link>
            </li>
            <li>
              <Link to="/#donations" className="hover:text-white transition-colors">
                Available Donations
              </Link>
            </li>
            <li>
              <Link to="/foundation" className="hover:text-white transition-colors inline-flex items-center gap-1">
                <HeartHandshake className="w-3.5 h-3.5 text-accent-500" />
                Foundation (Demo)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white mb-3">Portals</h4>
          <ul className="space-y-2 text-sm text-forest-200">
            <li>
              <Link to="/register?role=restaurant" className="hover:text-white transition-colors">
                Donate Surplus Food
              </Link>
            </li>
            <li>
              <Link to="/register?role=volunteer" className="hover:text-white transition-colors">
                Become a Volunteer
              </Link>
            </li>
            <li>
              <Link to="/register?role=ngo" className="hover:text-white transition-colors">
                Register an NGO
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition-colors">
                Sign In
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-forest-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-forest-300">
          <span>© {new Date().getFullYear()} FoodBridge Platform. MERN Stack Technical Assessment.</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-accent-500" />
            Financial & contribution records are simulated demonstrations only.
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
