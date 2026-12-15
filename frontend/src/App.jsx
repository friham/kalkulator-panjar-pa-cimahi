import { Component, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppDataProvider } from './context/AppDataContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import RadiusTarifPage from './pages/RadiusTarifPage';
import PanduanSKPage from './pages/PanduanSKPage';
import LoginPage from './pages/admin/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function LayoutShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <>
      <ScrollManager />
      {!isAdminRoute && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/radius-tarif" element={<RadiusTarifPage />} />
          <Route path="/panduan" element={<PanduanSKPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
    </>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan pada tampilan.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: '#f8fafc' }}>
          <div style={{ maxWidth: 460, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '1.75rem', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.08)' }}>
            <h2 style={{ margin: '0 0 0.5rem', color: '#0d3311' }}>Terjadi Kesalahan Tampilan</h2>
            <p style={{ margin: '0 0 1.25rem', color: '#475569', fontSize: '0.92rem' }}>{this.state.message}</p>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppDataProvider>
        <BrowserRouter>
          <LayoutShell />
        </BrowserRouter>
      </AppDataProvider>
    </ErrorBoundary>
  );
}
