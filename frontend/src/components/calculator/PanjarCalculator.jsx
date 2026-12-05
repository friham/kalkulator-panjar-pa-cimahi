import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Printer,
  Copy,
  Check,
  RotateCcw,
  Laptop,
  Building2,
  Info,
  MapPin
} from 'lucide-react';
import { api, formatRupiah, terbilangRupiah } from '../../services/api';
import { useAppData } from '../../context/AppDataContext';
import './PanjarCalculator.css';

export default function PanjarCalculator({ preselectedCaseId = null, preselectedWilayahId = null }) {
  const { caseTypes, wilayah, settings, refreshBootstrap } = useAppData();

  const [caseTypeId, setCaseTypeId] = useState('');
  const [registrationMode, setRegistrationMode] = useState('reguler');
  const [pKecamatan, setPKecamatan] = useState('');
  const [pWilayahId, setPWilayahId] = useState('');
  const [tKecamatan, setTKecamatan] = useState('');
  const [tWilayahId, setTWilayahId] = useState('');
  const [extraTCount, setExtraTCount] = useState(0);

  const [result, setResult] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [copied, setCopied] = useState(false);

  const kecamatanList = useMemo(() => {
    const seen = [];
    for (const w of wilayah) {
      if (!seen.includes(w.kecamatan)) seen.push(w.kecamatan);
    }
    return seen;
  }, [wilayah]);

  const pKelurahanOptions = useMemo(
    () => wilayah.filter((w) => !pKecamatan || w.kecamatan === pKecamatan),
    [wilayah, pKecamatan]
  );

  const tKelurahanOptions = useMemo(
    () => wilayah.filter((w) => !tKecamatan || w.kecamatan === tKecamatan),
    [wilayah, tKecamatan]
  );

  const selectedCase = useMemo(
    () => caseTypes.find((c) => String(c.id) === String(caseTypeId)),
    [caseTypes, caseTypeId]
  );

  const selectedPWilayah = useMemo(
    () => wilayah.find((w) => String(w.id) === String(pWilayahId)),
    [wilayah, pWilayahId]
  );

  const selectedTWilayah = useMemo(
    () => wilayah.find((w) => String(w.id) === String(tWilayahId)),
    [wilayah, tWilayahId]
  );

  // Initialize sensible defaults when data loads
  useEffect(() => {
    if (caseTypes.length > 0 && !caseTypeId) {
      setCaseTypeId(String(caseTypes[0].id));
    }
    if (wilayah.length > 0 && !pWilayahId) {
      const firstCimahi = wilayah.find((w) => w.kecamatan === 'Cimahi Selatan') || wilayah[0];
      setPKecamatan(firstCimahi.kecamatan);
      setPWilayahId(String(firstCimahi.id));

      const secondCimahi = wilayah.find((w) => w.kecamatan === 'Cimahi Tengah') || wilayah[0];
      setTKecamatan(secondCimahi.kecamatan);
      setTWilayahId(String(secondCimahi.id));
    }
  }, [caseTypes, wilayah, caseTypeId, pWilayahId]);

  useEffect(() => {
    if (preselectedCaseId) {
      setCaseTypeId(String(preselectedCaseId));
    }
  }, [preselectedCaseId]);

  useEffect(() => {
    if (preselectedWilayahId) {
      const found = wilayah.find((w) => String(w.id) === String(preselectedWilayahId));
      if (found) {
        setPKecamatan(found.kecamatan);
        setPWilayahId(String(found.id));
      }
    }
  }, [preselectedWilayahId, wilayah]);

  const handleKecamatanChange = (side, newKec) => {
    const firstMatch = wilayah.find((w) => w.kecamatan === newKec);
    if (side === 'P') {
      setPKecamatan(newKec);
      setPWilayahId(firstMatch ? String(firstMatch.id) : '');
    } else {
      setTKecamatan(newKec);
      setTWilayahId(firstMatch ? String(firstMatch.id) : '');
    }
  };

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (!caseTypeId || !pWilayahId) return;
    if (selectedCase?.category === 'gugatan' && !tWilayahId) {
      setCalcError('Silakan pilih wilayah Tergugat/Termohon.');
      return;
    }

    try {
      setCalculating(true);
      setCalcError('');
      const res = await api.post('/calculate', {
        caseTypeId: Number(caseTypeId),
        registrationMode,
        pWilayahId: Number(pWilayahId),
        tWilayahId: selectedCase?.category === 'gugatan' ? Number(tWilayahId) : null,
        extraTCount: selectedCase?.category === 'gugatan' ? Number(extraTCount) : 0
      });
      if (res.data?.success) {
        setResult(res.data.data);
        refreshBootstrap();
      }
    } catch (err) {
      setCalcError(err.response?.data?.message || 'Terjadi kesalahan saat menghitung panjar.');
    } finally {
      setCalculating(false);
    }
  };

  const handleReset = () => {
    setRegistrationMode('reguler');
    setExtraTCount(0);
    setResult(null);
    setCalcError('');
  };

  const handleCopySummary = () => {
    if (!result) return;
    const lines = [
      `ESTIMASI PANJAR BIAYA PERKARA - PA KOTA CIMAHI`,
      `Jenis Perkara: ${result.caseType.name} (${result.registrationMode.toUpperCase()})`,
      `Penggugat/Pemohon: ${result.pWilayah.kelurahan}, ${result.pWilayah.kecamatan} (${result.pWilayah.zoneName})`,
      result.tWilayah
        ? `Tergugat/Termohon: ${result.tWilayah.kelurahan}, ${result.tWilayah.kecamatan} (${result.tWilayah.zoneName})`
        : null,
      `---`,
      ...result.breakdown.map((b) => `${b.label}: ${formatRupiah(b.subtotal)}`),
      `---`,
      `TOTAL TAKSIRAN PANJAR: ${formatRupiah(result.totalAmount)}`
    ].filter(Boolean);

    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="calc-section" id="kalkulator">
      <div className="container">
        <div className="calc-shell">
          <div className="calc-shell__header no-print">
            <div>
              <span className="calc-shell__badge">
                <Calculator size={14} /> Simulasi SKUM • PA Kota Cimahi
              </span>
              <h2 className="calc-shell__title">Kalkulator Panjar Biaya Perkara</h2>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.88)' }}>
              {settings.sk_reference || 'Mengacu pada komponen SK Ketua PA Kota Cimahi'}
            </div>
          </div>

          <div className="calc-shell__body">
            {/* LEFT FORM */}
            <form className="calc-form no-print" onSubmit={handleCalculate}>
              <div className="calc-field-group">
                <label className="calc-label">1. Pilih Jalur Pendaftaran</label>
                <div className="calc-mode-grid">
                  <button
                    type="button"
                    className={`calc-mode-btn ${registrationMode === 'reguler' ? 'calc-mode-btn--active' : ''}`}
                    onClick={() => setRegistrationMode('reguler')}
                  >
                    <span className="calc-mode-btn__title">
                      <Building2 size={16} /> Reguler (PTSP)
                    </span>
                    <span className="calc-mode-btn__desc">
                      Pendaftaran langsung di kantor & panggilan tatap muka
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`calc-mode-btn ${registrationMode === 'ecourt' ? 'calc-mode-btn--active' : ''}`}
                    onClick={() => setRegistrationMode('ecourt')}
                  >
                    <span className="calc-mode-btn__title">
                      <Laptop size={16} /> e-Court (Elektronik)
                    </span>
                    <span className="calc-mode-btn__desc">
                      Panggilan Pemohon/Penggugat elektronik (lebih hemat)
                    </span>
                  </button>
                </div>
              </div>

              <div className="calc-field-group">
                <label className="calc-label" htmlFor="case-type-select">
                  <span>2. Pilih Jenis Perkara</span>
                  {selectedCase && (
                    <span className="calc-radius-pill">
                      {selectedCase.category === 'gugatan' ? 'Perkara Gugatan' : 'Perkara Permohonan'}
                    </span>
                  )}
                </label>
                <select
                  id="case-type-select"
                  className="calc-select"
                  value={caseTypeId}
                  onChange={(e) => setCaseTypeId(e.target.value)}
                >
                  {caseTypes.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name} ({ct.category === 'gugatan' ? 'Gugatan' : 'Permohonan'})
                    </option>
                  ))}
                </select>
                {selectedCase?.description && (
                  <small style={{ color: 'var(--gray-500)', fontSize: '0.78rem' }}>
                    {selectedCase.description}
                  </small>
                )}
              </div>

              {/* Penggugat / Pemohon Location */}
              <div className="calc-party-box">
                <div className="calc-party-box__header">
                  <span className="calc-party-box__title">
                    3. Domisili {selectedCase?.category === 'gugatan' ? 'Penggugat' : 'Pemohon'}
                  </span>
                  {selectedPWilayah && (
                    <span className="calc-radius-pill">
                      <MapPin size={12} /> {selectedPWilayah.zone_name} (
                      {registrationMode === 'ecourt'
                        ? 'Rp 0 e-Court'
                        : formatRupiah(selectedPWilayah.tarif_panggilan)}
                      )
                    </span>
                  )}
                </div>
                <div className="calc-two-cols">
                  <div>
                    <label className="calc-label" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
                      Kecamatan / Kategori
                    </label>
                    <select
                      className="calc-select"
                      value={pKecamatan}
                      onChange={(e) => handleKecamatanChange('P', e.target.value)}
                    >
                      {kecamatanList.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="calc-label" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
                      Kelurahan / Wilayah
                    </label>
                    <select
                      className="calc-select"
                      value={pWilayahId}
                      onChange={(e) => setPWilayahId(e.target.value)}
                    >
                      {pKelurahanOptions.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.kelurahan}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Tergugat / Termohon Location (only for gugatan) */}
              {selectedCase?.category === 'gugatan' && (
                <div className="calc-party-box">
                  <div className="calc-party-box__header">
                    <span className="calc-party-box__title">4. Domisili Tergugat / Termohon</span>
                    {selectedTWilayah && (
                      <span className="calc-radius-pill">
                        <MapPin size={12} /> {selectedTWilayah.zone_name} (
                        {formatRupiah(selectedTWilayah.tarif_panggilan)}/panggil)
                      </span>
                    )}
                  </div>
                  <div className="calc-two-cols">
                    <div>
                      <label className="calc-label" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
                        Kecamatan / Kategori
                      </label>
                      <select
                        className="calc-select"
                        value={tKecamatan}
                        onChange={(e) => handleKecamatanChange('T', e.target.value)}
                      >
                        {kecamatanList.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="calc-label" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
                        Kelurahan / Wilayah
                      </label>
                      <select
                        className="calc-select"
                        value={tWilayahId}
                        onChange={(e) => setTWilayahId(e.target.value)}
                      >
                        {tKelurahanOptions.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.kelurahan}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="calc-label" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
                      Tambahan Pihak Tergugat / Turut Tergugat (Opsional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      className="calc-input"
                      value={extraTCount}
                      onChange={(e) => setExtraTCount(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                    />
                  </div>
                </div>
              )}

              {calcError && (
                <div style={{ color: 'var(--error)', fontSize: '0.86rem', fontWeight: 600 }}>
                  {calcError}
                </div>
              )}

              <div className="calc-actions">
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={calculating}>
                  <Calculator size={18} />
                  {calculating ? 'Menghitung...' : 'Hitung Estimasi Panjar'}
                </button>
                <button type="button" className="btn-outline" onClick={handleReset}>
                  <RotateCcw size={16} /> Reset
                </button>
              </div>
            </form>

            {/* RIGHT RESULT CARD (Screen View) */}
            <div className="calculator-result-card">
              {!result ? (
                <div className="calc-empty-state">
                  <Calculator size={46} style={{ color: 'var(--primary-300)', marginBottom: 12 }} />
                  <h3 style={{ margin: '0 0 6px', color: 'var(--primary-950)' }}>
                    Siap Menghitung Panjar Biaya
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>
                    Pilih jalur pendaftaran, jenis perkara, dan wilayah domisili para pihak lalu klik{' '}
                    <strong>Hitung Estimasi Panjar</strong> untuk melihat rincian biaya resmi.
                  </p>
                </div>
              ) : (
                <>
                  <div className="calc-result__top">
                    <div>
                      <h3 className="calc-result__title">
                        Rincian Taksiran Panjar — {result.caseType.name}
                      </h3>
                      <div className="calc-result__meta">
                        Jalur: <strong>{result.registrationMode === 'ecourt' ? 'e-Court' : 'Reguler'}</strong>{' '}
                        • Pemohon/Penggugat: <strong>{result.pWilayah.kelurahan}</strong> ({result.pWilayah.zoneName})
                        {result.tWilayah && (
                          <>
                            {' '}• Tergugat: <strong>{result.tWilayah.kelurahan}</strong> ({result.tWilayah.zoneName})
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="calc-breakdown-list">
                    {result.breakdown.map((item) => (
                      <div key={item.code} className="calc-breakdown-item">
                        <div>
                          <div className="calc-breakdown-item__name">{item.label}</div>
                          <div className="calc-breakdown-item__detail">{item.detail}</div>
                        </div>
                        <div className="calc-breakdown-item__amount">{formatRupiah(item.subtotal)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="calc-total-banner">
                    <div>
                      <div className="calc-total-banner__label">Total Taksiran Panjar Biaya</div>
                      <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                        Sisa panjar dikembalikan setelah perkara inkrah
                      </div>
                    </div>
                    <div className="calc-total-banner__value">{formatRupiah(result.totalAmount)}</div>
                  </div>

                  <div className="calc-disclaimer">
                    <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      Hasil di atas merupakan <strong>taksiran awal</strong>. Apabila dalam proses
                      persidangan diperlukan panggilan tambahan atau biaya lain, pihak berperkara akan
                      diinformasikan oleh Kasir PTSP. Jika ada kelebihan panjar, wajib dikembalikan.
                    </span>
                  </div>

                  <div className="calc-actions no-print">
                    <button type="button" className="btn-gold" onClick={() => window.print()}>
                      <Printer size={16} /> Cetak / PDF Estimasi
                    </button>
                    <button type="button" className="btn-outline" onClick={handleCopySummary}>
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? 'Tersalin!' : 'Salin Rincian'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* DEDICATED OFFICIAL A4 SKUM PRINT SHEET */}
          {result && (
            <div className="print-skum-sheet" aria-hidden="true">
              <div className="print-kop">
                <img
                  src="/images/logo-pa-cimahi.png"
                  alt="Logo Pengadilan Agama Kota Cimahi"
                  className="print-kop__logo"
                />
                <div className="print-kop__text">
                  <div className="print-kop__super">
                    Mahkamah Agung Republik Indonesia • Direktorat Jenderal Badan Peradilan Agama
                  </div>
                  <div className="print-kop__title">PENGADILAN AGAMA KOTA CIMAHI KELAS IA</div>
                  <div className="print-kop__addr">
                    {settings.court_address ||
                      'Jl. Baros, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi 40533'}{' '}
                    • Telp. {settings.court_phone || '(022) 63191919'} • Email:{' '}
                    {settings.court_email || 'surat@pa-cimahi.go.id'}
                  </div>
                </div>
              </div>

              <div className="print-doc-heading">
                <h2>LEMBAR TAKSIRAN PANJAR BIAYA PERKARA (SIMULASI SKUM)</h2>
                <p>
                  Dicetak pada:{' '}
                  {new Date(result.calculatedAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}{' '}
                  • Referensi: {settings.sk_reference || 'SK Ketua PA Kota Cimahi'}
                </p>
              </div>

              <table className="print-meta-table">
                <tbody>
                  <tr>
                    <td className="label">Jenis Perkara</td>
                    <td>
                      <strong>{result.caseType.name}</strong> (
                      {result.caseType.category === 'gugatan' ? 'Perkara Gugatan' : 'Perkara Permohonan'})
                    </td>
                    <td className="label">Jalur Pendaftaran</td>
                    <td>
                      <strong>
                        {result.registrationMode === 'ecourt'
                          ? 'e-Court (Elektronik)'
                          : 'Reguler (Konvensional / PTSP)'}
                      </strong>
                    </td>
                  </tr>
                  <tr>
                    <td className="label">
                      {result.caseType.category === 'gugatan' ? 'Domisili Penggugat' : 'Domisili Pemohon'}
                    </td>
                    <td>
                      Kel. {result.pWilayah.kelurahan}, Kec. {result.pWilayah.kecamatan} (
                      {result.pWilayah.zoneName})
                    </td>
                    <td className="label">
                      {result.caseType.category === 'gugatan' ? 'Domisili Tergugat' : 'Pihak Tambahan'}
                    </td>
                    <td>
                      {result.tWilayah ? (
                        <>
                          Kel. {result.tWilayah.kelurahan}, Kec. {result.tWilayah.kecamatan} (
                          {result.tWilayah.zoneName})
                          {result.extraTCount > 0 ? ` + ${result.extraTCount} Pihak Tambahan` : ''}
                        </>
                      ) : (
                        'Tidak ada pihak lawan (Voluntair)'
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="print-items-table">
                <thead>
                  <tr>
                    <th className="center">No</th>
                    <th>Uraian Komponen Biaya</th>
                    <th>Keterangan / Perhitungan</th>
                    <th className="num">Jumlah (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.breakdown.map((item, idx) => (
                    <tr key={item.code}>
                      <td className="center">{idx + 1}</td>
                      <td>
                        <strong>{item.label}</strong>
                      </td>
                      <td>{item.detail}</td>
                      <td className="num">{formatRupiah(item.subtotal)}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td colSpan="3">TOTAL TAKSIRAN PANJAR BIAYA PERKARA</td>
                    <td className="num">{formatRupiah(result.totalAmount)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="print-terbilang">
                <strong>Terbilang:</strong> <em>{terbilangRupiah(result.totalAmount)}</em>
              </div>

              <div className="print-notes">
                <strong>Catatan Penting:</strong>
                <ul>
                  <li>
                    Lembar ini merupakan <strong>estimasi taksiran awal</strong> panjar biaya perkara
                    dari Sistem Kalkulator Panjar PA Kota Cimahi dan bukan bukti setoran pembayaran bank.
                  </li>
                  <li>
                    Apabila dalam proses persidangan terdapat sisa panjar setelah putusan berkekuatan
                    hukum tetap, sisa panjar wajib dikembalikan kepada pihak berperkara.
                  </li>
                  <li>
                    Bagi masyarakat tidak mampu tersedia layanan pembebasan biaya perkara (Prodeo) sesuai
                    PERMA No. 1 Tahun 2014 melalui Meja PTSP PA Kota Cimahi.
                  </li>
                </ul>
              </div>

              <div className="print-signature-grid">
                <div className="print-stamp-box">
                  Dicetak secara otomatis melalui Portal Kalkulator Panjar Biaya Perkara PA Kota Cimahi.
                  <br />
                  Harap bawa lembar simulasi ini ke Meja I / PTSP untuk penerbitan SKUM resmi.
                </div>
                <div className="print-sign-box">
                  <div>
                    Cimahi,{' '}
                    {new Date(result.calculatedAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </div>
                  <div>Verifikasi Meja I / PTSP PA Kota Cimahi</div>
                  <div className="print-sign-line">Petugas Layanan PTSP</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
