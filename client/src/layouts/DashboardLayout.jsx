import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import { useAuth } from '../hooks/useAuth';

const DashboardLayout = ({ title, subtitle }) => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-forest-50">
      <Navbar />
      <div className="bg-forest-700 text-white border-b border-forest-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              {user && <StatusBadge status={user.verificationStatus} />}
            </div>
            {subtitle && <p className="text-sm text-forest-200 mt-1">{subtitle}</p>}
          </div>
          {user && (
            <div className="bg-forest-800/70 border border-forest-600 rounded-xl px-4 py-2 text-xs">
              <p className="font-semibold text-white">
                {user.organizationName || user.name}
              </p>
              <p className="text-forest-200 capitalize">{user.role} Portal</p>
            </div>
          )}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {user?.role === 'ngo' && user.verificationStatus === 'pending' && (
          <AlertMessage
            type="info"
            message="Your NGO account is pending Admin verification. You can browse available donations and update your profile, but only verified NGOs are eligible to receive assigned deliveries."
          />
        )}
        {user?.role === 'ngo' && user.verificationStatus === 'rejected' && (
          <AlertMessage
            type="error"
            message="Your NGO verification was rejected by the administrator. Please contact support or update your profile details."
          />
        )}
        {user?.role === 'restaurant' && user.verificationStatus === 'pending' && (
          <AlertMessage
            type="info"
            message="Your restaurant verification is pending Admin review. You may still publish safe, unexpired food donations."
          />
        )}
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
