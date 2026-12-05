import { useEffect, useState } from 'react';
import { Accessibility, X, RotateCcw } from 'lucide-react';

export default function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [fontScale, setFontScale] = useState('normal');
  const [highContrast, setHighContrast] = useState(false);
  const [grayscale, setGrayscale] = useState(false);
  const [dyslexic, setDyslexic] = useState(false);
  const [highlightLinks, setHighlightLinks] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-a11y-font-scale', fontScale);
    html.setAttribute('data-a11y-contrast', highContrast ? 'high' : 'normal');
    html.setAttribute('data-a11y-grayscale', grayscale ? 'true' : 'false');
    html.setAttribute('data-a11y-dyslexic', dyslexic ? 'true' : 'false');
    html.setAttribute('data-a11y-highlight-links', highlightLinks ? 'true' : 'false');
  }, [fontScale, highContrast, grayscale, dyslexic, highlightLinks]);

  const resetAll = () => {
    setFontScale('normal');
    setHighContrast(false);
    setGrayscale(false);
    setDyslexic(false);
    setHighlightLinks(false);
  };

  return (
    <>
      <button
        type="button"
        className="a11y-floating-btn no-print"
        onClick={() => setOpen((o) => !o)}
        title="Menu Aksesibilitas"
        aria-label="Menu Aksesibilitas"
      >
        <Accessibility size={22} />
      </button>

      {open && (
        <div className="a11y-panel animate-fade-in-up no-print">
          <div className="modal-card__header" style={{ padding: '0.85rem 1rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Aksesibilitas Layar</span>
            <button type="button" className="modal-close-btn" onClick={() => setOpen(false)}>
              <X size={15} />
            </button>
          </div>
          <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-600)' }}>Ukuran Teks</div>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[
                { key: 'normal', label: 'Normal' },
                { key: 'lg', label: 'Besar' },
                { key: 'xl', label: 'Sangat Besar' }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`news-filter-btn ${fontScale === opt.key ? 'news-filter-btn--active' : ''}`}
                  style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.76rem' }}
                  onClick={() => setFontScale(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', cursor: 'pointer' }}>
              <span>Kontras Tinggi</span>
              <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', cursor: 'pointer' }}>
              <span>Mode Skala Abu-Abu</span>
              <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', cursor: 'pointer' }}>
              <span>Font Ramah Disleksia (Lexend)</span>
              <input type="checkbox" checked={dyslexic} onChange={(e) => setDyslexic(e.target.checked)} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', cursor: 'pointer' }}>
              <span>Sorot Semua Tautan</span>
              <input type="checkbox" checked={highlightLinks} onChange={(e) => setHighlightLinks(e.target.checked)} />
            </label>

            <button type="button" className="btn-outline" onClick={resetAll} style={{ marginTop: 4, padding: '0.5rem' }}>
              <RotateCcw size={14} /> Reset Pengaturan
            </button>
          </div>
        </div>
      )}
    </>
  );
}
