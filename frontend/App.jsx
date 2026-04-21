import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Dashboard } from './pages/Dashboard';
import { TutorDashboardPage } from './pages/TutorDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminPage } from './pages/AdminPage';
import { MaterialsLibrary } from './pages/MaterialsLibrary';
import { MaterialDetail } from './pages/MaterialDetail';
import { AdminModeration } from './pages/AdminModeration';
import { UploadForm } from './components/materials/UploadForm';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { ClassroomDetail } from './pages/ClassroomDetails';
import { ClassroomPaymentPage } from './pages/ClassroomPaymentPage';
import { SessionsPage } from './pages/SessionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { QaPage } from './pages/QaPage';
import { QaQuestionPage } from './pages/QaQuestionPage';
import { ToastContainer } from './components/ui/Toast';

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripeKey
  ? (window.__stepupStripePromise || (window.__stepupStripePromise = loadStripe(stripeKey)))
  : null;

function getDashboardPathByRole(role) {
  if (role === 'tutor') return '/tutor-dashboard';
  if (role === 'admin') return '/admin-dashboard';
  return '/dashboard';
}

// Protected Route Component
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

function RoleRoute({ allowedRoles, children }) {
  const { currentUser } = useAuth();
  const role = currentUser?.role || 'student';
  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPathByRole(role)} replace />;
  }
  return children;
}

function AppContent() {
  const location = useLocation();
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const roleDashboardPath = getDashboardPathByRole(currentUser?.role);
  const isPublicRoute = ['/', '/login', '/register'].includes(location.pathname);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (isPublicRoute) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to={roleDashboardPath} replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to={roleDashboardPath} replace /> : <RegisterPage />}
        />
      </Routes>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Routes>
          <Route
            path="/dashboard"
            element={(
              <RoleRoute allowedRoles={['student', 'representative']}>
                <Dashboard />
              </RoleRoute>
            )}
          />
          <Route
            path="/tutor-dashboard"
            element={(
              <RoleRoute allowedRoles={['tutor']}>
                <TutorDashboardPage />
              </RoleRoute>
            )}
          />
          <Route
            path="/admin-dashboard"
            element={(
              <RoleRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </RoleRoute>
            )}
          />
          <Route path="/library" element={<MaterialsLibrary />} />
          <Route path="/library/:id" element={<MaterialDetail />} />
          <Route path="/classrooms" element={<ClassroomsPage />} />
          <Route path="/classrooms/:id/payment" element={<ClassroomPaymentPage />} />
          <Route path="/classrooms/:id" element={<ClassroomDetail />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/qa" element={<QaPage />} />
          <Route path="/qa/:id" element={<QaQuestionPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route
            path="/admin"
            element={(
              <RoleRoute allowedRoles={['admin']}>
                <AdminPage />
              </RoleRoute>
            )}
          />
          <Route path="/admin/moderation" element={<AdminModeration />} />
          <Route
            path="/admin/analytics"
            element={<Navigate to="/admin?tab=analytics" replace />}
          />
          <Route
            path="/upload"
            element={
              <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-xl border border-gray-200 dark:border-gray-700">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 font-display">
                  Upload Material
                </h1>
                <UploadForm
                  onSuccess={() => (window.location.href = '/library')}
                  onCancel={() => window.history.back()}
                />
              </div>
            }
          />
          <Route path="/notifications" element={<Navigate to={roleDashboardPath} replace />} />
          <Route path="*" element={<Navigate to={roleDashboardPath} replace />} />
        </Routes>

      </DashboardLayout>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ThemeProvider>
          <AuthProvider>
            <Elements stripe={stripePromise}>
              <AppContent />
              <ToastContainer />
            </Elements>
          </AuthProvider>
        </ThemeProvider>
      </Router>
    </ErrorBoundary>
  );
}
