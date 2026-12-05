import { useEffect, useState } from 'react';
import { Search, X, MapPin, Scale, FileText } from 'lucide-react';
import { api, formatRupiah } from '../../services/api';

const QUICK_CHIPS = ['Utama', 'Baros', 'Cipageran', 'Cerai Gugat', 'Cerai Talak', 'e-Court', 'Prodeo'];

export default function GlobalSearchModal({ isOpen, onClose, initialQuery = '', onSelectWilayah, onSelectCase }) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState({ wilayah: [], caseTypes: [], announcements: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
    }
  }, [isOpen, initialQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ wilayah: [], caseTypes: [], announcements: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.get('/search', { params: { q: trimmed } });
        if (res.data?.success) {
          setResults(res.data.data);
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasResults =
    results.wilayah.length > 0 || results.caseTypes.length > 0 || results.announcements.length > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--gray-200)',
            background: '#ffffff'
          }}
        >
          <Search size={20} style={{ color: 'var(--primary-800)' }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kelurahan di Kota Cimahi, jenis perkara, atau informasi SK..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '0.98rem',
              fontFamily: 'var(--font-primary)'
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--gray-500)' }}
            >
              Hapus
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            style={{
              border: '1px solid var(--gray-300)',
              background: 'var(--gray-50)',
              borderRadius: 8,
              padding: '4px 10px',
              fontSize: '0.78rem',
              cursor: 'pointer'
            }}
          >
            Esc
          </button>
        </div>

        <div className="modal-card__body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!query.trim() && (
            <div>
              <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: 'var(--gray-600)' }}>
                Saran pencarian cepat:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="news-filter-btn"
                    onClick={() => setQuery(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && <p style={{ margin: 0, color: 'var(--gray-500)' }}>Mencari informasi...</p>}

          {!loading && query.trim() && !hasResults && (
            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--gray-500)' }}>
              Tidak ada hasil ditemukan untuk <strong>&ldquo;{query}&rdquo;</strong>.
            </div>
          )}

          {results.wilayah.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: 'var(--gray-500)', textTransform: 'uppercase' }}>
                Kelurahan & Zona Radius
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {results.wilayah.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      if (onSelectWilayah) onSelectWilayah(w.id);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      border: '1px solid var(--gray-200)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <MapPin size={16} style={{ color: 'var(--primary-800)' }} />
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--primary-950)' }}>{w.kelurahan}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)' }}>{w.kecamatan}</div>
                      </div>
                    </div>
                    <span className="calc-radius-pill">
                      {w.zone_name} • {formatRupiah(w.tarif_panggilan)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.caseTypes.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: 'var(--gray-500)', textTransform: 'uppercase' }}>
                Jenis Perkara
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {results.caseTypes.map((ct) => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => {
                      if (onSelectCase) onSelectCase(ct.id);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      border: '1px solid var(--gray-200)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <Scale size={16} style={{ color: 'var(--primary-800)' }} />
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--primary-950)' }}>{ct.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)' }}>{ct.description}</div>
                      </div>
                    </div>
                    <span className="news-card__badge">{ct.category}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.announcements.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: 'var(--gray-500)', textTransform: 'uppercase' }}>
                Informasi & Ketentuan
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {results.announcements.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      border: '1px solid var(--gray-200)',
                      background: 'var(--gray-50)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--primary-950)' }}>
                      <FileText size={15} /> {a.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--gray-600)', marginTop: 4 }}>{a.excerpt}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
