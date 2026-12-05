import { useState } from 'react';
import { MessageCircle, X, Send, Bot } from 'lucide-react';

const FAQ_ANSWERS = [
  {
    keywords: ['radius', 'kelurahan', 'cimahi', 'tarif'],
    answer:
      'Tarif panggilan ditentukan oleh zona Radius I, II, atau III berdasarkan kelurahan domisili para pihak di Kecamatan Cimahi Selatan, Cimahi Tengah, atau Cimahi Utara. Anda bisa cek di menu "Daftar Radius" atau langsung pilih kelurahan di Kalkulator.'
  },
  {
    keywords: ['ecourt', 'e-court', 'elektronik', 'online'],
    answer:
      'Pada pendaftaran e-Court, pihak Penggugat/Pemohon yang memiliki domisili elektronik tidak dikenakan biaya transport jurusita untuk panggilan elektronik (Rp 0), sehingga total panjar menjadi jauh lebih hemat.'
  },
  {
    keywords: ['sisa', 'kembali', 'lebih', 'kurang'],
    answer:
      'Panjar biaya perkara bersifat taksiran sementara. Jika setelah perkara berkekuatan hukum tetap masih terdapat sisa uang panjar, sisa tersebut wajib dikembalikan kepada pihak berperkara melalui PTSP / transfer.'
  },
  {
    keywords: ['prodeo', 'gratis', 'tidak mampu', 'sktm'],
    answer:
      'Sesuai PERMA No. 1 Tahun 2014, masyarakat tidak mampu dapat mengajukan layanan Prodeo (pembebasan biaya perkara) dengan melampirkan SKTM dari kelurahan atau kartu PKH/KIP/KKS ke meja PTSP PA Kota Cimahi.'
  }
];

function getReply(input) {
  const q = input.toLowerCase();
  for (const item of FAQ_ANSWERS) {
    if (item.keywords.some((kw) => q.includes(kw))) return item.answer;
  }
  return 'Terima kasih atas pertanyaan Anda. Anda dapat menanyakan seputar "radius kelurahan", "e-Court", "pengembalian sisa panjar", atau "layanan Prodeo gratis", atau hubungi PTSP PA Kota Cimahi di (022) 63191919.';
}

export default function VirtualAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Halo! Saya SAPA (Asisten Virtual Informasi Panjar PA Kota Cimahi). Ada yang ingin ditanyakan tentang perhitungan panjar, e-Court, atau Prodeo?'
    }
  ]);

  const sendText = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = getReply(trimmed);
    setMessages((prev) => [...prev, { sender: 'user', text: trimmed }, { sender: 'bot', text: reply }]);
    setInput('');
  };

  return (
    <>
      <button
        type="button"
        className="va-floating-btn no-print"
        onClick={() => setOpen((o) => !o)}
        aria-label="Buka Asisten Virtual SAPA"
      >
        <MessageCircle size={18} />
        <span>Tanya SAPA</span>
      </button>

      {open && (
        <div className="va-chatbox animate-fade-in-up no-print">
          <div className="va-chatbox__header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Bot size={20} style={{ color: 'var(--gold-300)' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>SAPA - Asisten Panjar</div>
                <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>Online • Informasi PA Cimahi</div>
              </div>
            </div>
            <button type="button" className="modal-close-btn" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </div>

          <div className="va-chatbox__body">
            {messages.map((m, idx) => (
              <div key={idx} className={`va-msg va-msg--${m.sender}`}>
                {m.text}
              </div>
            ))}
          </div>

          <div style={{ padding: '0.5rem 0.75rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.35rem', flexWrap: 'wrap', background: '#ffffff' }}>
            {['Hemat e-Court?', 'Sisa panjar?', 'Syarat Prodeo?'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendText(q)}
                style={{
                  fontSize: '0.72rem',
                  padding: '3px 8px',
                  borderRadius: 999,
                  border: '1px solid var(--primary-200)',
                  background: 'var(--primary-50)',
                  color: 'var(--primary-900)',
                  cursor: 'pointer'
                }}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
            }}
            style={{ display: 'flex', padding: '0.6rem', gap: '0.45rem', borderTop: '1px solid var(--gray-200)', background: '#ffffff' }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan..."
              style={{
                flex: 1,
                border: '1px solid var(--gray-300)',
                borderRadius: 8,
                padding: '0.45rem 0.7rem',
                fontSize: '0.84rem'
              }}
            />
            <button type="submit" className="btn-primary" style={{ padding: '0.45rem 0.75rem' }}>
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
