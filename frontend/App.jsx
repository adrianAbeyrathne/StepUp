import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Dashboard } from './pages/Dashboard';
import { MaterialsLibrary } from './pages/MaterialsLibrary';
import { MaterialDetail } from './pages/MaterialDetail';
import { AdminModeration } from './pages/AdminModeration';
import { AdminPage } from './pages/AdminPage';
import { UploadForm } from './components/materials/UploadForm';
import { NotificationsPanel } from './components/notifications/NotificationsPanel';
import { mockNotifications } from './data/mockData';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { ClassroomDetail } from './pages/ClassroomDetails';
import { SessionsPage } from './pages/SessionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ToastContainer } from './components/ui/Toast';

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

function AppContent() {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuth();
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
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
      </Routes>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/library" element={<MaterialsLibrary />} />
          <Route path="/library/:id" element={<MaterialDetail />} />
          <Route path="/classrooms" element={<ClassroomsPage />} />
          <Route path="/classrooms/:id" element={<ClassroomDetail />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/moderation" element={<AdminModeration />} />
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
          <Route path="/notifications" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        {/* Global Notifications Panel */}
        <NotificationsPanel
          isOpen={location.pathname === '/notifications'}
          onClose={() => window.history.back()}
          notifications={mockNotifications}
          onMarkRead={() => {}}
        />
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
            <AppContent />
            <ToastContainer />
          </AuthProvider>
        </ThemeProvider>
      </Router>
    </ErrorBoundary>
  );
}