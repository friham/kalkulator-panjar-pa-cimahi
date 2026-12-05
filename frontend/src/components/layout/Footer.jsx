import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, ExternalLink, Clock, ChevronRight } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';

export default function Footer() {
  const { settings } = useAppData();

  const address =
    settings.court_address ||
    'Jl. Baros, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533';
  const phone = settings.court_phone || '(022) 63191919';
  const email = settings.court_email || 'surat@pa-cimahi.go.id';
  const hours =
    settings.service_hours || 'Senin - Kamis: 08.00 - 16.30 WIB | Jumat: 08.00 - 17.00 WIB';

  return (
    <footer className="footer">
      <div className="footer__top-line" />
      <div className="container">
        <div className="footer__grid">
          <div className="footer__col">
            <div className="footer__brand">
              <img
                src="/images/logo-pa-cimahi.png"
                alt="Logo PA Kota Cimahi"
                className="footer__brand-logo"
              />
              <div>
                <h3 className="footer__brand-title">Pengadilan Agama</h3>
                <p className="footer__brand-subtitle">Kota Cimahi Kelas IA</p>
              </div>
            </div>
            <p className="footer__desc">
              Sistem Informasi Kalkulator Panjar Biaya Perkara berbasis web untuk mendukung
              keterbukaan informasi biaya berperkara bagi masyarakat pencari keadilan di Kota Cimahi.
            </p>
            <div className="footer__hours">
              <div className="footer__hours-title">
                <Clock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Jam Layanan PTSP
              </div>
              <div>{hours}</div>
            </div>
          </div>

          <div className="footer__col">
            <h4 className="footer__col-title">Tautan Cepat</h4>
            <ul className="footer__links">
              <li>
                <Link to="/">
                  <ChevronRight size={14} /> Beranda Sistem
                </Link>
              </li>
              <li>
                <Link to="/#kalkulator">
                  <ChevronRight size={14} /> Kalkulator Panjar
                </Link>
              </li>
              <li>
                <Link to="/radius-tarif">
                  <ChevronRight size={14} /> Daftar Radius & Kelurahan
                </Link>
              </li>
              <li>
                <Link to="/panduan">
                  <ChevronRight size={14} /> Panduan & Prodeo
                </Link>
              </li>
              <li>
                <Link to="/admin/login">
                  <ChevronRight size={14} /> Login Administrator
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer__col">
            <h4 className="footer__col-title">Layanan Online</h4>
            <ul className="footer__links">
              <li>
                <a href="https://ecourt.mahkamahagung.go.id" target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={14} /> e-Court Mahkamah Agung
                </a>
              </li>
              <li>
                <a
                  href="https://gugatanmandiri.badilag.mahkamahagung.go.id"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={14} /> Gugatan Mandiri
                </a>
              </li>
              <li>
                <a href="https://web.pa-cimahi.go.id/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={14} /> Portal Resmi PA Cimahi
                </a>
              </li>
              <li>
                <a href="https://siwas.mahkamahagung.go.id" target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={14} /> Pengaduan SIWAS
                </a>
              </li>
            </ul>
          </div>

          <div className="footer__col">
            <h4 className="footer__col-title">Hubungi Kami</h4>
            <div className="footer__contacts">
              <a
                className="footer__contact"
                href={`https://maps.google.com/?q=${encodeURIComponent(address)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin size={16} style={{ flexShrink: 0, marginTop: 2, color: '#e5c35e' }} />
                <span>{address}</span>
              </a>
              <div className="footer__contact">
                <Phone size={16} style={{ flexShrink: 0, color: '#e5c35e' }} />
                <span>{phone}</span>
              </div>
              <a className="footer__contact" href={`mailto:${email}`}>
                <Mail size={16} style={{ flexShrink: 0, color: '#e5c35e' }} />
                <span>{email}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          © {new Date().getFullYear()} Pengadilan Agama Kota Cimahi Kelas IA • Proyek Kerja Praktik{' '}
          <strong>Muhammad Ilham (2311043)</strong> — Sistem Kalkulator Panjar Biaya Perkara
        </div>
      </div>
    </footer>
  );
}
