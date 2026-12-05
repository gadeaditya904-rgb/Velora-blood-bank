import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VeloraProvider } from './context/VeloraContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import DonorsAppointmentsPage from './pages/DonorsAppointmentsPage';
import InventoryPage from './pages/InventoryPage';
import DonationsTestsPage from './pages/DonationsTestsPage';
import HospitalsRecipientsPage from './pages/HospitalsRecipientsPage';
import RequestsTransactionsPage from './pages/RequestsTransactionsPage';
import ClinicalStaffPage from './pages/ClinicalStaffPage';
import ApiIntegrationPage from './pages/ApiIntegrationPage';

export default function App() {
  return (
    <VeloraProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="donors" element={<DonorsAppointmentsPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="donations" element={<DonationsTestsPage />} />
            <Route path="hospitals" element={<HospitalsRecipientsPage />} />
            <Route path="requests" element={<RequestsTransactionsPage />} />
            <Route path="team" element={<ClinicalStaffPage />} />
            <Route path="api-config" element={<ApiIntegrationPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </VeloraProvider>
  );
}
