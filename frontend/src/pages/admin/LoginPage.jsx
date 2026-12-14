import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import './LoginPage.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="admin-login-page">
      <div className="admin-login__bg" />
      <div className="admin-login__overlay" />

      <div className="admin-login__card animate-fade-in-up">
        <div className="admin-login__brand-panel">
          <div className="admin-login__brand-top">
            <div className="admin-login__logo-wrap">
              <img
                src="/images/logo-pa-cimahi.png"
                alt="Logo Pengadilan Agama Kota Cimahi"
                className="admin-login__logo"
              />
            </div>

            <span className="admin-login__badge">
              <ShieldCheck size={13} /> Panel Administrator
            </span>

            <h1 className="admin-login__brand-title">
              Sistem Kalkulator Panjar Biaya Perkara
            </h1>

            <p className="admin-login__brand-desc">
              Pengadilan Agama Kota Cimahi Kelas IA. Kelola tarif zona radius 15 kelurahan Kota
              Cimahi, komponen PNBP/ATK, jenis perkara, serta pengumuman SK secara dinamis.
            </p>
          </div>

          <Link to="/" className="admin-login__back-link">
            <ArrowLeft size={15} /> Kembali ke Halaman Utama
          </Link>
        </div>

        <form className="admin-login__form-panel" onSubmit={handleSubmit}>
          <div>
            <h2 className="admin-login__form-title">Masuk ke Dashboard</h2>
            <p className="admin-login__form-sub">
              Masukkan akun administrator untuk mengelola konfigurasi tarif.
            </p>
          </div>

          <div>
            <label className="calc-label" style={{ marginBottom: 6 }} htmlFor="login-username">
              Username
            </label>
            <div className="admin-login__input-wrap">
              <User size={16} className="admin-login__input-icon" />
              <input
                id="login-username"
                type="text"
                className="admin-login__input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="calc-label" style={{ marginBottom: 6 }} htmlFor="login-password">
              Password
            </label>
            <div className="admin-login__input-wrap">
              <Lock size={16} className="admin-login__input-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="admin-login__input"
                placeholder="Masukkan password admin..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="admin-login__eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && <div className="admin-login__error">{error}</div>}

          <button type="submit" className="btn-primary" style={{ padding: '0.85rem 1.25rem' }} disabled={loading}>
            <ShieldCheck size={18} />
            {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
          </button>

          <div className="admin-login__demo-box">
            <span>Akun Demo KP:</span>
            <span>
              <code>admin</code> / <code>admin123</code>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
