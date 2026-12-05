import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppDataProvider } from './context/AppDataContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import VirtualAssistant from './components/widgets/VirtualAssistant';
import AccessibilityWidget from './components/widgets/AccessibilityWidget';
import HomePage from './pages/HomePage';
import RadiusTarifPage from './pages/RadiusTarifPage';
import PanduanSKPage from './pages/PanduanSKPage';
import LoginPage from './pages/admin/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';

function LayoutShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <>
      {!isAdminRoute && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/radius-tarif" element={<RadiusTarifPage />} />
          <Route path="/panduan" element={<PanduanSKPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <VirtualAssistant />}
      {!isAdminRoute && <AccessibilityWidget />}
    </>
  );
}

export default function App() {
  return (
    <AppDataProvider>
      <BrowserRouter>
        <LayoutShell />
      </BrowserRouter>
    </AppDataProvider>
  );
}
