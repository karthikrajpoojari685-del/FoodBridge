import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FoundationPage from './pages/FoundationPage';

import RestaurantDashboard from './dashboards/RestaurantDashboard';
import VolunteerDashboard from './dashboards/VolunteerDashboard';
import NgoDashboard from './dashboards/NgoDashboard';
import AdminDashboard from './dashboards/AdminDashboard';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Pages */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/foundation" element={<FoundationPage />} />
        </Route>

        {/* Restaurant Portal */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['restaurant']}>
              <DashboardLayout
                title="Restaurant Partner Dashboard"
                subtitle="Publish safe, unexpired surplus food donations and track delivery status."
              />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard/restaurant" element={<RestaurantDashboard />} />
        </Route>

        {/* Volunteer Portal */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['volunteer']}>
              <DashboardLayout
                title="Volunteer Delivery Dashboard"
                subtitle="Browse available surplus pickups, coordinate verified NGO drop-offs, and track demo incentives."
              />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard/volunteer" element={<VolunteerDashboard />} />
        </Route>

        {/* NGO Portal */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['ngo']}>
              <DashboardLayout
                title="NGO Partner Dashboard"
                subtitle="Manage incoming deliveries, submit food requests, and confirm received meals."
              />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard/ngo" element={<NgoDashboard />} />
        </Route>

        {/* Admin Portal */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout
                title="Admin Operations & Analytics"
                subtitle="Verify NGOs and restaurants, monitor platform impact, and manage demo compensation rates."
              />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
