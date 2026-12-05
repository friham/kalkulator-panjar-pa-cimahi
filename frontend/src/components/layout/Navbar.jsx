import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, Calculator, ShieldCheck } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Beranda', to: '/' },
  {
    label: 'Kalkulator & Tarif',
    children: [
      { label: 'Kalkulator Panjar Biaya', to: '/#kalkulator' },
      { label: 'Daftar Radius Kota Cimahi', to: '/radius-tarif' },
      { label: 'Komponen Biaya Perkara', to: '/radius-tarif#komponen' }
    ]
  },
  {
    label: 'Panduan & SK',
    children: [
      { label: 'Panduan Pengajuan Perkara', to: '/panduan' },
      { label: 'Perbandingan Reguler vs e-Court', to: '/panduan#ecourt' },
      { label: 'Layanan Prodeo (Gratis)', to: '/panduan#prodeo' },
      { label: 'Pengembalian Sisa Panjar', to: '/panduan#sisa-panjar' }
    ]
  },
  {
    label: 'Portal PA Cimahi',
    children: [
      { label: 'Website Resmi PA Cimahi', href: 'https://web.pa-cimahi.go.id/' },
      { label: 'e-Court Mahkamah Agung', href: 'https://ecourt.mahkamahagung.go.id' },
      { label: 'Gugatan Mandiri', href: 'https://gugatanmandiri.badilag.mahkamahagung.go.id' },
      { label: 'SIWAS Pengaduan', href: 'https://siwas.mahkamahagung.go.id' }
    ]
  }
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setOpenIndex(null);
  }, [location.pathname, location.hash]);

  return (
    <>
      <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`} aria-label="Navigasi Utama">
        <div className="navbar__container">
          <Link to="/" className="navbar__logo">
            <img
              src="/images/logo-pa-cimahi.png"
              alt="Logo Pengadilan Agama Kota Cimahi"
              className="navbar__logo-icon"
            />
            <div className="navbar__logo-text">
              <span className="navbar__logo-title">PA Kota Cimahi</span>
              <span className="navbar__logo-subtitle">Kalkulator Panjar Perkara</span>
            </div>
          </Link>

          <div className="navbar__right">
            <div className="navbar__menu">
              {NAV_ITEMS.map((item, idx) => {
                const hasChildren = Array.isArray(item.children);
                const isActive = item.to && location.pathname === item.to;
                return (
                  <div
                    key={item.label}
                    className="navbar__item"
                    onMouseEnter={() => hasChildren && setOpenIndex(idx)}
                    onMouseLeave={() => hasChildren && setOpenIndex(null)}
                  >
                    {hasChildren ? (
                      <button
                        type="button"
                        className={`navbar__link ${openIndex === idx ? 'navbar__link--active' : ''}`}
                        onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                      >
                        <span>{item.label}</span>
                        <ChevronDown size={14} />
                      </button>
                    ) : (
                      <Link to={item.to} className={`navbar__link ${isActive ? 'navbar__link--active' : ''}`}>
                        <span>{item.label}</span>
                      </Link>
                    )}

                    {hasChildren && openIndex === idx && (
                      <div className="navbar__dropdown animate-fade-in-down">
                        {item.children.map((sub) =>
                          sub.href ? (
                            <a
                              key={sub.label}
                              href={sub.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="navbar__dropdown-item"
                            >
                              {sub.label}
                            </a>
                          ) : (
                            <Link key={sub.label} to={sub.to} className="navbar__dropdown-item">
                              {sub.label}
                            </Link>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              <Link to="/#kalkulator" className="navbar__link navbar__link--cta">
                <Calculator size={15} />
                <span>Hitung Panjar</span>
              </Link>

              <Link to="/admin/login" className="navbar__link" title="Panel Admin">
                <ShieldCheck size={16} />
                <span>Admin</span>
              </Link>
            </div>

            <button
              type="button"
              className="navbar__toggle"
              aria-label="Toggle Menu"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div className="navbar__mobile-drawer animate-fade-in-down">
          <Link to="/" className="navbar__mobile-link">Beranda</Link>
          <Link to="/#kalkulator" className="navbar__mobile-link">Kalkulator Panjar Biaya</Link>
          <Link to="/radius-tarif" className="navbar__mobile-link">Daftar Radius & Tarif Cimahi</Link>
          <Link to="/panduan" className="navbar__mobile-link">Panduan & SK Panjar</Link>
          <Link to="/admin/login" className="navbar__mobile-link">Panel Admin</Link>
        </div>
      )}
    </>
  );
}
