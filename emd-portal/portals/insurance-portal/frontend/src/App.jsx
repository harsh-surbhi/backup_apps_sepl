import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';

const RedirectToMainLogin = () => {
  useEffect(() => {
    // Only redirect if we're not already on the main login page
    const currentPath = window.location.pathname;
    if (!currentPath.includes('/login') && currentPath.includes('/insurance')) {
      console.log('Redirecting from insurance portal to main login');
      window.location.href = '/login';
    }
  }, []);
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-xl">Redirecting to login...</div>
    </div>
  );
};

// Storage helper functions for insurance portal state
const getInsurancePortalState = () => {
  try {
    const stored = localStorage.getItem('insurance_portal_state');
    if (stored) {
      const parsed = JSON.parse(stored);
      const blockedPages = ['/forbidden', '/login', '/error'];
      const lastPage = parsed?.lastPage;

      if (!lastPage || blockedPages.some((p) => lastPage.startsWith(p))) {
        return { lastPage: '/dashboard' };
      }

      return parsed;
    }
  } catch (error) {
    console.error('Failed to restore insurance portal state:', error);
  }
  return { lastPage: '/dashboard' };
};

const setInsurancePortalState = (state) => {
  try {
    localStorage.setItem('insurance_portal_state', JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save insurance portal state:', error);
  }
};

// Route tracker component to persist current page
const RouteTracker = () => {
  const location = useLocation();
  
  useEffect(() => {
    // Save current route to localStorage (remove /insurance prefix for clean storage)
    const path = location.pathname.replace(/^\/insurance/, '') || '/dashboard';
    const blockedPages = ['/forbidden', '/login', '/error'];

    if (blockedPages.some((p) => path.startsWith(p))) {
      return;
    }

    setInsurancePortalState({ lastPage: path });
  }, [location.pathname]);
  
  return null;
};
import Dashboard from './pages/Dashboard';
import Policies from './pages/Policies';
import Payments from './pages/Payments';
import PolicyCategories from './pages/PolicyCategories';
import CategoryDetails from './pages/CategoryDetails';
import UpcomingRenewals from './pages/UpcomingRenewals';
import RenewalDetails from './pages/RenewalDetails';
import MyPolicies from './pages/MyPolicies';
import UserPolicyBreakdown from './pages/UserPolicyBreakdown';
import CategoryPaymentSummary from './pages/CategoryPaymentSummary';
import CategoryPaymentDetails from './pages/CategoryPaymentDetails';
import UserPolicyDetails from './pages/UserPolicyDetails';
import UserPolicyTypeDetails from './pages/UserPolicyTypeDetails';
import Insurers from './pages/Insurers';
import Agencies from './pages/Agencies';
import FamilyMembers from './pages/FamilyMembers';
import ErrorDisplay from './pages/ErrorDisplay';
import ErrorPage from './pages/ErrorPage';
import NotFound from './pages/NotFound';
import AccessDenied from './pages/AccessDenied';

function App() {
  // Get last visited page from localStorage
  const savedState = getInsurancePortalState();
  const lastPage = savedState.lastPage || '/dashboard';
  
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <Router basename="/insurance">
            <RouteTracker />
            <Routes>
              <Route path="/login" element={<RedirectToMainLogin />} />
              <Route path="/error" element={<ErrorDisplay />} />
              <Route path="/error/:statusCode" element={<ErrorPage />} />
              <Route path="/forbidden" element={<AccessDenied />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/policies"
            element={
              <ProtectedRoute>
                <Policies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inactive-expired-policies"
            element={
              <ProtectedRoute>
                <Policies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments"
            element={
              <ProtectedRoute>
                <Payments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/policy-categories"
            element={
              <ProtectedRoute>
                <PolicyCategories />
              </ProtectedRoute>
            }
          />
          <Route
            path="/category-details/:category"
            element={
              <ProtectedRoute>
                <CategoryDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/upcoming-renewals"
            element={
              <ProtectedRoute>
                <UpcomingRenewals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/renewal-details/:category"
            element={
              <ProtectedRoute>
                <RenewalDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-policies"
            element={
              <ProtectedRoute>
                <MyPolicies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/annual-premium-breakdown"
            element={
              <ProtectedRoute adminOnly={true}>
                <UserPolicyBreakdown />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment-category-summary"
            element={
              <ProtectedRoute>
                <CategoryPaymentSummary />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment-category-details/:categoryId"
            element={
              <ProtectedRoute>
                <CategoryPaymentDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/insurers"
            element={
              <ProtectedRoute adminOnly={true}>
                <Insurers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agencies"
            element={
              <ProtectedRoute adminOnly={true}>
                <Agencies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/family-members"
            element={
              <ProtectedRoute adminOnly={true}>
                <FamilyMembers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-policy-details/:userId"
            element={
              <ProtectedRoute adminOnly={true}>
                <UserPolicyDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-policy-details/:userId/type/:section/:policyType"
            element={
              <ProtectedRoute adminOnly={true}>
                <UserPolicyTypeDetails />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to={lastPage} replace />} />
          
          {/* Catch-all route for undefined pages */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
