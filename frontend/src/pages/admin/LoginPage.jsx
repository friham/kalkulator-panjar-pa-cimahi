import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User } from 'lucide-react';
import { api } from '../../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const res = await api.post('/auth/login', { username, password });
      if (res.data?.success) {
        localStorage.setItem('panjar_admin_token', res.data.token);
        localStorage.setItem('panjar_admin_user', JSON.stringify(res.data.user));
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal. Periksa username dan password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0d3311 0%, #1b5e20 60%, #2e7d32 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 430,
          background: '#ffffff',
          borderRadius: 20,
          boxShadow: 'var(--shadow-2xl)',
          overflow: 'hidden',
          border: '2px solid rgba(212, 175, 55, 0.45)'
        }}
      >
        <div
          style={{
            background: '#0d3311',
            color: '#ffffff',
            padding: '1.75rem 1.5rem',
            textAlign: 'center',
            borderBottom: '3px solid var(--gold-500)'
          }}
        >
          <img
            src="/images/logo-pa-cimahi.png"
            alt="Logo PA Cimahi"
            width="58"
            height="58"
            style={{ marginBottom: 10 }}
          />
          <h1 style={{ margin: 0, fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
            Panel Administrator
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--gold-300)' }}>
            Kalkulator Panjar Biaya Perkara • PA Kota Cimahi
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label className="calc-label" style={{ marginBottom: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <User size={15} /> Username
              </span>
            </label>
            <input
              type="text"
              className="calc-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="calc-label" style={{ marginBottom: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Lock size={15} /> Password
              </span>
            </label>
            <input
              type="password"
              className="calc-input"
              placeholder="Masukkan password admin..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div style={{ color: 'var(--error)', fontSize: '0.84rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            <ShieldCheck size={17} />
            {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
          </button>

          <div
            style={{
              background: 'var(--gray-50)',
              border: '1px solid var(--gray-200)',
              borderRadius: 10,
              padding: '0.7rem 0.9rem',
              fontSize: '0.78rem',
              color: 'var(--gray-600)'
            }}
          >
            Akun default demo KP: <code>admin</code> / <code>admin123</code>
          </div>
        </form>
      </div>
    </div>
  );
}
