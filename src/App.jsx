import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { VeloraProvider } from './context/VeloraContext';
import ErrorBoundary from './components/ErrorBoundary';
import AppLoader from './components/AppLoader';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import BloodDonationGuidePage from './pages/BloodDonationGuidePage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DonorsAppointmentsPage from './pages/DonorsAppointmentsPage';
import InventoryPage from './pages/InventoryPage';
import DonationsTestsPage from './pages/DonationsTestsPage';
import HospitalsRecipientsPage from './pages/HospitalsRecipientsPage';
import RequestsTransactionsPage from './pages/RequestsTransactionsPage';
import ClinicalStaffPage from './pages/ClinicalStaffPage';
import ApiIntegrationPage from './pages/ApiIntegrationPage';
import NotFoundPage from './pages/NotFoundPage';

const ROUTE_TITLES = {
  '/': 'Home | Velora Blood Bank',
  '/learn-more': 'Blood Donation Guide | Velora',
  '/login': 'Sign In | Velora Blood Bank',
  '/dashboard': 'Operations Dashboard | Velora Blood Bank',
  '/donors': 'Donors & Appointments | Velora Blood Bank',
  '/inventory': 'Blood Banks & Stock | Velora Blood Bank',
  '/donations': 'Donations & Lab Screening | Velora Blood Bank',
  '/hospitals': 'Hospitals & Recipients | Velora Blood Bank',
  '/requests': 'Requests & Ledger | Velora Blood Bank',
  '/team': 'Doctors & Staff | Velora Blood Bank',
  '/api-config': 'API & Schema Configuration | Velora Blood Bank',
};

function RouteTitleManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] || 'Page Not Found | Velora Blood Bank';
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <RouteTitleManager />
      <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="learn-more" element={<BloodDonationGuidePage />} />
            <Route path="login" element={<LoginPage />} />
            <Route
              path="dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="donors"
              element={
                <ProtectedRoute>
                  <DonorsAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventory"
              element={
                <ProtectedRoute>
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="donations"
              element={
                <ProtectedRoute>
                  <DonationsTestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="hospitals"
              element={
                <ProtectedRoute>
                  <HospitalsRecipientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="requests"
              element={
                <ProtectedRoute>
                  <RequestsTransactionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="team"
              element={
                <ProtectedRoute>
                  <ClinicalStaffPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="api-config"
              element={
                <ProtectedRoute>
                  <ApiIntegrationPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
      </Routes>
      <AppLoader />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VeloraProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </VeloraProvider>
    </ErrorBoundary>
  );
}
