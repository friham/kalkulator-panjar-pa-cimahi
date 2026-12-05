import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search,
  Calculator,
  Megaphone,
  X,
  ArrowRight,
  Scale,
  FileSignature,
  Laptop,
  Award,
  MapPin,
  ShieldCheck,
  Users,
  Landmark,
  Info
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { formatRupiah } from '../services/api';
import PanjarCalculator from '../components/calculator/PanjarCalculator';
import GlobalSearchModal from '../components/modals/GlobalSearchModal';

const ICON_MAP = {
  FileSignature,
  Scale,
  Laptop,
  Award,
  Users,
  Landmark,
  MapPin,
  ShieldCheck
};

export default function HomePage() {
  const { settings, caseTypes, wilayah, announcements, stats } = useAppData();
  const location = useLocation();

  const [heroTab, setHeroTab] = useState('calc'); // 'calc' | 'search'
  const [heroSearchInput, setHeroSearchInput] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [tickerHidden, setTickerHidden] = useState(false);
  const [tickerModalOpen, setTickerModalOpen] = useState(false);

  const [preselectedCaseId, setPreselectedCaseId] = useState(null);
  const [preselectedWilayahId, setPreselectedWilayahId] = useState(null);
  const [radiusFilter, setRadiusFilter] = useState('Semua');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  useEffect(() => {
    if (location.hash === '#kalkulator') {
      const el = document.getElementById('kalkulator');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const scrollToCalculator = (caseId = null, wilayahId = null) => {
    if (caseId) setPreselectedCaseId(caseId);
    if (wilayahId) setPreselectedWilayahId(wilayahId);
    const el = document.getElementById('kalkulator');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredWilayah = useMemo(() => {
    if (radiusFilter === 'Semua') return wilayah;
    if (radiusFilter === 'Khusus') {
      return wilayah.filter((w) => !w.kecamatan.startsWith('Cimahi'));
    }
    return wilayah.filter((w) => w.kecamatan === radiusFilter);
  }, [wilayah, radiusFilter]);

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    if (heroTab === 'calc') {
      const q = heroSearchInput.trim().toLowerCase();
      if (q) {
        const matchedCase = caseTypes.find((c) => c.name.toLowerCase().includes(q));
        const matchedWilayah = wilayah.find((w) => w.kelurahan.toLowerCase().includes(q));
        scrollToCalculator(matchedCase?.id || null, matchedWilayah?.id || null);
      } else {
        scrollToCalculator();
      }
    } else {
      setSearchModalOpen(true);
    }
  };

  const quickCards = useMemo(() => {
    const firstSix = caseTypes.slice(0, 6).map((ct) => ({
      id: ct.id,
      title: ct.name,
      desc: ct.description,
      icon: ICON_MAP[ct.icon] || Scale,
      action: () => scrollToCalculator(ct.id, null)
    }));
    return [
      ...firstSix,
      {
        id: 'radius-list',
        title: 'Daftar Radius Cimahi',
        desc: 'Cek zona radius & tarif panggilan 15 kelurahan se-Kota Cimahi',
        icon: MapPin,
        to: '/radius-tarif'
      },
      {
        id: 'prodeo-info',
        title: 'Layanan Prodeo (Gratis)',
        desc: 'Informasi pembebasan biaya perkara bagi masyarakat tidak mampu',
        icon: ShieldCheck,
        to: '/panduan#prodeo'
      }
    ];
  }, [caseTypes]);

  const tickerText =
    settings.ticker_text ||
    'INFORMASI RESMI: Hitung taksiran panjar biaya perkara PA Kota Cimahi secara transparan • Pendaftaran e-Court lebih hemat biaya panggilan • Sisa panjar wajib dikembalikan.';

  return (
    <div className="home-page">
      {/* 1. HERO SECTION (Exact PA Cimahi Visuals) */}
      <section className="hero">
        <div className="hero__bg-photo" />
        <div className="hero__bg-pattern" />
        <div className="hero__bg-overlay" />

        {!tickerHidden && (
          <div className="hero__ticker">
            <span className="hero__ticker-badge">
              <Megaphone size={13} /> INFO PANJAR
            </span>
            <div
              className="hero__ticker-content"
              onClick={() => setTickerModalOpen(true)}
              title="Klik untuk membaca pengumuman lengkap"
            >
              <span className="hero__ticker-text">{tickerText}</span>
            </div>
            <button
              type="button"
              className="hero__ticker-btn"
              onClick={() => setTickerHidden(true)}
              title="Sembunyikan pengumuman"
              aria-label="Tutup ticker"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="hero__content container">
          <div className="hero__badge animate-fade-in-up">
            <Scale size={14} /> Transparansi Biaya Perkara • PA Kota Cimahi Kelas IA
          </div>

          <h1 className="hero__title animate-fade-in-up">
            Kalkulator Panjar Biaya Perkara
            <span className="hero__title-city">Pengadilan Agama Kota Cimahi</span>
          </h1>

          <p className="hero__subtitle animate-fade-in-up">
            Hitung estimasi taksiran awal panjar biaya perkara (SKUM) berdasarkan jenis perkara,
            jalur pendaftaran Reguler atau e-Court, serta zona radius kelurahan di Kota Cimahi.
          </p>

          <div className="hero__search-container animate-fade-in-up">
            <div className="hero__search-tabs">
              <button
                type="button"
                className={`hero__search-tab ${heroTab === 'calc' ? 'hero__search-tab--active' : ''}`}
                onClick={() => setHeroTab('calc')}
              >
                <Calculator size={15} /> Hitung Cepat Panjar
              </button>
              <button
                type="button"
                className={`hero__search-tab ${heroTab === 'search' ? 'hero__search-tab--active' : ''}`}
                onClick={() => {
                  setHeroTab('search');
                  setSearchModalOpen(true);
                }}
              >
                <Search size={15} /> Cek Radius Kelurahan & Info SK
              </button>
            </div>

            <form className="hero__search-bar" onSubmit={handleHeroSubmit}>
              <Search size={18} style={{ color: 'var(--gray-400)', marginLeft: 8, flexShrink: 0 }} />
              <input
                type="text"
                className="hero__search-input"
                value={heroSearchInput}
                onChange={(e) => setHeroSearchInput(e.target.value)}
                placeholder={
                  heroTab === 'calc'
                    ? 'Ketik jenis perkara atau kelurahan (misal: Cerai Gugat, Baros, Cipageran)...'
                    : 'Cari kelurahan, radius, atau dokumen SK...'
                }
              />
              <button type="submit" className="hero__search-btn">
                {heroTab === 'calc' ? (
                  <>
                    <Calculator size={16} /> Mulai Hitung
                  </>
                ) : (
                  <>
                    <Search size={16} /> Cari Info
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="hero__wave" aria-hidden="true">
          <svg viewBox="0 0 1440 90" preserveAspectRatio="none">
            <path
              fill="#fafbfc"
              d="M0,45 C240,95 480,0 720,45 C960,90 1200,15 1440,52 L1440,90 L0,90 Z"
            />
          </svg>
        </div>
      </section>

      {/* 2. INTERACTIVE KALKULATOR PANJAR SECTION */}
      <PanjarCalculator
        preselectedCaseId={preselectedCaseId}
        preselectedWilayahId={preselectedWilayahId}
      />

      {/* 3. QUICK ACCESS GRID (Jenis Perkara & Layanan) */}
      <section className="quick-access" id="layanan">
        <div className="container">
          <div className="quick-access__header">
            <span className="quick-access__tag">Layanan & Simulasi Cepat</span>
            <h2 className="section-title">Pilih Jenis Perkara Anda</h2>
            <p className="section-subtitle">
              Klik salah satu jenis perkara di bawah ini untuk langsung memilihnya di Kalkulator
              Panjar Biaya Perkara
            </p>
          </div>

          <div className="quick-access__grid">
            {quickCards.map((card) => {
              const IconComp = card.icon;
              if (card.to) {
                return (
                  <Link key={card.id} to={card.to} className="quick-access__card">
                    <div className="quick-access__icon-wrapper">
                      <IconComp size={22} />
                    </div>
                    <h3 className="quick-access__card-title">{card.title}</h3>
                    <p className="quick-access__card-desc">{card.desc}</p>
                    <span className="quick-access__card-arrow">
                      Buka Halaman <ArrowRight size={14} />
                    </span>
                  </Link>
                );
              }
              return (
                <button
                  key={card.id}
                  type="button"
                  className="quick-access__card"
                  onClick={card.action}
                >
                  <div className="quick-access__icon-wrapper">
                    <IconComp size={22} />
                  </div>
                  <h3 className="quick-access__card-title">{card.title}</h3>
                  <p className="quick-access__card-desc">{card.desc}</p>
                  <span className="quick-access__card-arrow">
                    Hitung Panjar <ArrowRight size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. STATS / RINGKASAN TRANSPARANSI */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-section__header">
            <h2 className="section-title">Ringkasan Cakupan & Transparansi</h2>
            <p className="stats-section__period">WILAYAH YURISDIKSI KOTA CIMAHI • KELAS IA</p>
          </div>

          <div className="stats-section__grid">
            <div className="survey-card">
              <div className="survey-card__top">
                <span className="survey-card__abbr">WILAYAH</span>
                <MapPin size={18} style={{ color: 'var(--primary-700)' }} />
              </div>
              <p className="survey-card__title">CAKUPAN ZONA RADIUS CIMAHI</p>
              <div className="survey-card__score">
                {stats.totalKecamatanCimahi} Kec / {stats.totalKelurahanCimahi} Kel
              </div>
              <div className="survey-card__grade">Cimahi Selatan, Tengah & Utara</div>
            </div>

            <div className="survey-card">
              <div className="survey-card__top">
                <span className="survey-card__abbr">PERKARA</span>
                <Scale size={18} style={{ color: 'var(--primary-700)' }} />
              </div>
              <p className="survey-card__title">JENIS PERKARA TERSEDIA</p>
              <div className="survey-card__score">{stats.totalCaseTypes} Jenis</div>
              <div className="survey-card__grade">Mendukung Jalur Reguler & e-Court</div>
            </div>

            <div className="survey-card">
              <div className="survey-card__top">
                <span className="survey-card__abbr">SIMULASI</span>
                <Calculator size={18} style={{ color: 'var(--primary-700)' }} />
              </div>
              <p className="survey-card__title">RIWAYAT HITUNG DI SISTEM</p>
              <div className="survey-card__score">{stats.totalSimulations}x</div>
              <div className="survey-card__grade">Sisa Panjar Wajib Dikembalikan 100%</div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. DIREKTORI RADIUS & PENGUMUMAN SK */}
      <section className="news-section">
        <div className="container">
          <div className="quick-access__header">
            <span className="quick-access__tag">Referensi Tarif Radius</span>
            <h2 className="section-title">Daftar Radius Kelurahan Kota Cimahi</h2>
            <p className="section-subtitle">
              Tarif biaya panggilan per pihak disesuaikan berdasarkan jarak kelurahan terhadap Kantor
              PA Kota Cimahi (Jl. Baros, Kel. Utama)
            </p>
          </div>

          <div className="news-filters">
            {['Semua', 'Cimahi Selatan', 'Cimahi Tengah', 'Cimahi Utara', 'Khusus'].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`news-filter-btn ${radiusFilter === tab ? 'news-filter-btn--active' : ''}`}
                onClick={() => setRadiusFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="cms-table-responsive" style={{ marginBottom: '3.5rem' }}>
            <table className="cms-content-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kecamatan / Kategori</th>
                  <th>Kelurahan / Wilayah</th>
                  <th>Zona Radius</th>
                  <th>Tarif Panggilan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredWilayah.map((w, idx) => (
                  <tr key={w.id}>
                    <td>{idx + 1}</td>
                    <td>{w.kecamatan}</td>
                    <td>
                      <strong>{w.kelurahan}</strong>
                    </td>
                    <td>
                      <span className="calc-radius-pill">{w.zone_name}</span>
                    </td>
                    <td>
                      <strong>{formatRupiah(w.tarif_panggilan)}</strong>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                        onClick={() => scrollToCalculator(null, w.id)}
                      >
                        Pakai di Kalkulator
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="quick-access__header" style={{ marginBottom: '1.75rem' }}>
            <span className="quick-access__tag">Informasi & Ketentuan</span>
            <h2 className="section-title">Pengumuman & Dasar Ketentuan Biaya</h2>
          </div>

          <div className="news-grid">
            {announcements.map((item) => (
              <article key={item.id} className="news-card">
                <div className="news-card__meta">
                  <span className="news-card__badge">{item.category}</span>
                  <span>{item.published_at}</span>
                </div>
                <h3 className="news-card__title">{item.title}</h3>
                <p className="news-card__excerpt">{item.excerpt}</p>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ alignSelf: 'flex-start', padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
                  onClick={() => setSelectedAnnouncement(item)}
                >
                  Baca Selengkapnya <ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Modals */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        initialQuery={heroSearchInput}
        onSelectWilayah={(wId) => scrollToCalculator(null, wId)}
        onSelectCase={(cId) => scrollToCalculator(cId, null)}
      />

      {tickerModalOpen && (
        <div className="modal-overlay" onClick={() => setTickerModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="modal-card__header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                <Info size={18} /> Pengumuman Resmi PA Kota Cimahi
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setTickerModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-card__body">
              <p style={{ margin: 0, lineHeight: 1.7 }}>{tickerText}</p>
            </div>
          </div>
        </div>
      )}

      {selectedAnnouncement && (
        <div className="modal-overlay" onClick={() => setSelectedAnnouncement(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
            <div className="modal-card__header">
              <div style={{ fontWeight: 700 }}>{selectedAnnouncement.title}</div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedAnnouncement(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-card__body">
              <div style={{ display: 'flex', gap: 10, marginBottom: '0.85rem', fontSize: '0.8rem', color: 'var(--gray-500)' }}>
                <span className="news-card__badge">{selectedAnnouncement.category}</span>
                {selectedAnnouncement.doc_number && <span>Ref: {selectedAnnouncement.doc_number}</span>}
                <span>Tanggal: {selectedAnnouncement.published_at}</span>
              </div>
              <p style={{ margin: 0, lineHeight: 1.75, color: 'var(--gray-700)' }}>
                {selectedAnnouncement.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
