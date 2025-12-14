import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Loader2 } from 'lucide-react';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import CompleteRegistration from './pages/CompleteRegistration';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import MenuManagement from './pages/MenuManagement';
import TablesManagement from './pages/TablesManagement';
import Analytics from './pages/Analytics';
import GuestOrder from './pages/GuestOrder';

// Loading spinner component
const LoadingSpinner = () => (
  <div className="min-h-screen bg-surface flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mx-auto mb-4 shadow-glow animate-pulse">
        <svg
          className="w-6 h-6 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M3 9h18v10a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path d="M3 9V7a2 2 0 012-2h14a2 2 0 012 2v2" />
          <circle cx="12" cy="15" r="2" />
        </svg>
      </div>
      <Loader2 className="w-6 h-6 animate-spin text-primary-500 mx-auto" />
    </div>
  </div>
);

// Protected Route component
const ProtectedRoute = ({ children, requireOnboarding = true }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Ako korisnik nije završio onboarding, preusmeri ga
  if (requireOnboarding && !user.hasCompletedOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

// Onboarding Route - samo za korisnike koji nisu završili onboarding
const OnboardingRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Ako je onboarding završen, idi na dashboard
  if (user.hasCompletedOnboarding) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route (redirect to dashboard or onboarding if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (user) {
    // Preusmeri na onboarding ako nije završen
    if (!user.hasCompletedOnboarding) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              }
            />
            <Route
              path="/complete-registration/:token"
              element={
                <PublicRoute>
                  <CompleteRegistration />
                </PublicRoute>
              }
            />

            {/* Guest order page (public, no auth needed) */}
            <Route path="/o/:token" element={<GuestOrder />} />

            {/* Onboarding (requires auth, but not completed onboarding) */}
            <Route
              path="/onboarding"
              element={
                <OnboardingRoute>
                  <Onboarding />
                </OnboardingRoute>
              }
            />

            {/* Protected dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/menu"
              element={
                <ProtectedRoute>
                  <MenuManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/tables"
              element={
                <ProtectedRoute>
                  <TablesManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/analytics"
              element={
                <ProtectedRoute>
                  <Analytics />
                </ProtectedRoute>
              }
            />

            {/* Redirect root to dashboard or login */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 404 */}
            <Route
              path="*"
              element={
                <div className="min-h-screen bg-surface flex items-center justify-center p-4">
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mx-auto mb-6">
                      <span className="text-4xl font-bold text-white/30">404</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Stranica nije pronađena</h1>
                    <p className="text-white/50 mb-6">Stranica koju tražite ne postoji.</p>
                    <a
                      href="/"
                      className="text-primary-400 hover:text-primary-300 transition-colors"
                    >
                      Vratite se na početnu
                    </a>
                  </div>
                </div>
              }
            />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
