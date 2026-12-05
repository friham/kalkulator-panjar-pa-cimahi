import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, Calculator } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { formatRupiah } from '../services/api';

export default function RadiusTarifPage() {
  const { wilayah, radiusZones, costComponents } = useAppData();
  const [search, setSearch] = useState('');
  const [kecFilter, setKecFilter] = useState('Semua');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wilayah.filter((w) => {
      const matchKec =
        kecFilter === 'Semua' ||
        (kecFilter === 'Khusus' ? !w.kecamatan.startsWith('Cimahi') : w.kecamatan === kecFilter);
      const matchQ =
        !q ||
        w.kelurahan.toLowerCase().includes(q) ||
        w.kecamatan.toLowerCase().includes(q) ||
        w.zone_name.toLowerCase().includes(q);
      return matchKec && matchQ;
    });
  }, [wilayah, search, kecFilter]);

  return (
    <div style={{ paddingTop: '110px', paddingBottom: '4rem', minHeight: '85vh' }}>
      <div className="container">
        <div className="quick-access__header" style={{ marginBottom: '2rem' }}>
          <span className="quick-access__tag">Referensi Resmi Wilayah</span>
          <h1 className="section-title">Daftar Radius & Komponen Biaya Perkara</h1>
          <p className="section-subtitle">
            Cakupan lengkap 3 Kecamatan (15 Kelurahan) di Kota Cimahi beserta tarif zona radius dan
            rincian biaya tetap perkara.
          </p>
        </div>

        {/* Summary Radius Zones */}
        <div className="stats-section__grid" style={{ marginBottom: '2.5rem' }}>
          {radiusZones.map((rz) => (
            <div key={rz.id} className="survey-card">
              <div className="survey-card__top">
                <span className="survey-card__abbr">{rz.zone_code}</span>
                <MapPin size={18} style={{ color: 'var(--primary-700)' }} />
              </div>
              <p className="survey-card__title">{rz.zone_name.toUpperCase()}</p>
              <div className="survey-card__score" style={{ fontSize: '1.85rem' }}>
                {formatRupiah(rz.tarif_panggilan)}
              </div>
              <div className="survey-card__grade" style={{ fontWeight: 500, color: 'var(--gray-600)' }}>
                {rz.description}
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filter */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem'
          }}
        >
          <div className="news-filters" style={{ marginBottom: 0 }}>
            {['Semua', 'Cimahi Selatan', 'Cimahi Tengah', 'Cimahi Utara', 'Khusus'].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`news-filter-btn ${kecFilter === tab ? 'news-filter-btn--active' : ''}`}
                onClick={() => setKecFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 260, flex: '0 1 320px' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }}
            />
            <input
              type="text"
              className="calc-input"
              style={{ paddingLeft: 36 }}
              placeholder="Cari nama kelurahan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table Wilayah */}
        <div className="cms-table-responsive" style={{ marginBottom: '3.5rem' }}>
          <table className="cms-content-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Kecamatan</th>
                <th>Kelurahan</th>
                <th>Zona Radius</th>
                <th>Tarif Panggilan</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((w, i) => (
                <tr key={w.id}>
                  <td>{i + 1}</td>
                  <td>{w.kecamatan}</td>
                  <td><strong>{w.kelurahan}</strong></td>
                  <td><span className="calc-radius-pill">{w.zone_name}</span></td>
                  <td><strong>{formatRupiah(w.tarif_panggilan)}</strong></td>
                  <td style={{ color: 'var(--gray-600)' }}>{w.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Komponen Biaya Tetap */}
        <div id="komponen">
          <h2 className="section-title" style={{ fontSize: '1.6rem', marginBottom: '1rem' }}>
            Komponen Biaya Tetap & PNBP
          </h2>
          <div className="cms-table-responsive" style={{ marginBottom: '2rem' }}>
            <table className="cms-content-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Komponen</th>
                  <th>Nominal</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {costComponents.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.code}</code></td>
                    <td><strong>{c.name}</strong></td>
                    <td><strong>{formatRupiah(c.amount)}</strong></td>
                    <td style={{ color: 'var(--gray-600)' }}>{c.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Link to="/#kalkulator" className="btn-primary">
            <Calculator size={17} /> Buka Kalkulator Panjar
          </Link>
        </div>
      </div>
    </div>
  );
}
