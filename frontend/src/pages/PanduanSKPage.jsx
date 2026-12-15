import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Calculator, ShieldCheck, Laptop, RefreshCw } from 'lucide-react';

const FAQS = [
  {
    q: 'Apa yang dimaksud dengan Panjar Biaya Perkara?',
    a: 'Panjar biaya perkara adalah biaya awal yang bersifat taksiran sementara yang dibayarkan oleh Penggugat/Pemohon saat mendaftarkan perkara melalui Surat Kuasa Untuk Membayar (SKUM).'
  },
  {
    q: 'Mengapa biaya panggilan antara kelurahan satu dan lainnya berbeda?',
    a: 'Sesuai SK Ketua PA Kota Cimahi, wilayah Kota Cimahi dikelompokkan ke dalam zona Radius (Radius I, II, III) berdasarkan jarak dari Kantor PA Kota Cimahi di Jl. Baros, Kel. Utama. Wilayah luar kota menggunakan mekanisme delegasi/tabayun.'
  },
  {
    q: 'Bagaimana ketentuan pengembalian sisa panjar perkara?',
    a: 'Setelah perkara diputus dan berkekuatan hukum tetap (inkrah), apabila jumlah panjar yang disetor lebih besar daripada biaya riil selama persidangan, sisa panjar wajib dikembalikan 100% kepada pihak berperkara.'
  },
  {
    q: 'Apa perbedaan biaya antara jalur Reguler dan e-Court?',
    a: 'Pada pendaftaran e-Court, pihak yang memiliki domisili elektronik dipanggil secara elektronik tanpa biaya transport jurusita (Rp 0 untuk panggilan Penggugat/Pemohon), sehingga total panjar lebih hemat.'
  }
];

export default function PanduanSKPage() {
  const [openIdx, setOpenIdx] = useState(0);

  useEffect(() => {
    document.title = 'Panduan Panjar, e-Court & Prodeo | PA Kota Cimahi Kelas IA';
  }, []);

  return (
    <div style={{ paddingTop: '110px', paddingBottom: '4rem', minHeight: '85vh' }}>
      <div className="container">
        <div className="quick-access__header" style={{ marginBottom: '2.5rem' }}>
          <span className="quick-access__tag">Edukasi Pencari Keadilan</span>
          <h1 className="section-title">Panduan Panjar, e-Court & Layanan Prodeo</h1>
          <p className="section-subtitle">
            Informasi lengkap mengenai mekanisme perhitungan panjar biaya perkara, pendaftaran
            elektronik, dan pembebasan biaya bagi masyarakat tidak mampu.
          </p>
        </div>

        <div className="news-grid" style={{ marginBottom: '3rem' }}>
          <div className="news-card" id="ecourt">
            <div className="quick-access__icon-wrapper">
              <Laptop size={22} />
            </div>
            <h2 className="news-card__title">Pendaftaran e-Court vs Reguler</h2>
            <p className="news-card__excerpt">
              Sistem e-Court Mahkamah Agung RI memungkinkan pendaftaran perkara secara daring,
              pembayaran panjar melalui Virtual Account, dan pemanggilan elektronik (e-Summons)
              yang memangkas biaya panggilan Penggugat/Pemohon hingga Rp 0.
            </p>
          </div>

          <div className="news-card" id="prodeo">
            <div className="quick-access__icon-wrapper">
              <ShieldCheck size={22} />
            </div>
            <h2 className="news-card__title">Berperkara Gratis (Prodeo)</h2>
            <p className="news-card__excerpt">
              Berdasarkan PERMA No. 1 Tahun 2014, masyarakat kurang mampu dapat mengajukan
              pembebasan biaya perkara (Rp 0) dengan melampirkan Surat Keterangan Tidak Mampu
              (SKTM) dari Kelurahan atau kartu PKH / KIP / KKS di meja PTSP.
            </p>
          </div>

          <div className="news-card" id="sisa-panjar">
            <div className="quick-access__icon-wrapper">
              <RefreshCw size={22} />
            </div>
            <h2 className="news-card__title">Pengembalian Sisa Panjar</h2>
            <p className="news-card__excerpt">
              Setelah putusan berkekuatan hukum tetap, kasir perkara menghitung rincian biaya
              aktual. Sisa panjar yang belum terpakai akan dikembalikan langsung melalui PTSP atau
              transfer bank ke pihak berperkara.
            </p>
          </div>
        </div>

        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <h2 className="section-title" style={{ fontSize: '1.65rem', textAlign: 'center', marginBottom: '1.25rem' }}>
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '2rem' }}>
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--gray-200)',
                    borderRadius: 12,
                    overflow: 'hidden'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    style={{
                      width: '100%',
                      padding: '1rem 1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#ffffff',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.96rem',
                      color: 'var(--primary-950)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: '0.95rem 1.25rem',
                        borderTop: '1px solid var(--gray-200)',
                        background: 'var(--gray-50)',
                        fontSize: '0.92rem',
                        color: 'var(--gray-700)'
                      }}
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/#kalkulator" className="btn-primary">
              <Calculator size={17} /> Hitung Estimasi Panjar Sekarang
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
