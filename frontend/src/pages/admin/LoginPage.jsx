import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User, UserPlus, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import './LoginPage.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Login Administrator | Kalkulator Panjar PA Kota Cimahi';
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      if (mode === 'login') {
        const res = await api.post('/auth/login', { username, password });
        if (res.data?.success) {
          localStorage.setItem('panjar_admin_token', res.data.token);
          localStorage.setItem('panjar_admin_user', JSON.stringify(res.data.user));
          navigate('/admin/dashboard');
        }
      } else {
        if (password !== confirmPassword) {
          setError('Konfirmasi password tidak cocok.');
          setLoading(false);
          return;
        }
        const res = await api.post('/auth/register', {
          name,
          username,
          password,
          confirmPassword
        });
        if (res.data?.success) {
          localStorage.setItem('panjar_admin_token', res.data.token);
          localStorage.setItem('panjar_admin_user', JSON.stringify(res.data.user));
          navigate('/admin/dashboard');
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (mode === 'login' ? 'Login gagal. Periksa username dan password.' : 'Gagal membuat akun.')
      );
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
              Pengadilan Agama Kota Cimahi Kelas IA
            </p>
          </div>

          <Link to="/" className="admin-login__back-link">
            <ArrowLeft size={15} /> Kembali ke Halaman Utama
          </Link>
        </div>

        <form className="admin-login__form-panel" onSubmit={handleSubmit}>
          <div className="admin-login__tabs">
            <button
              type="button"
              className={`admin-login__tab ${mode === 'login' ? 'admin-login__tab--active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Masuk
            </button>
            <button
              type="button"
              className={`admin-login__tab ${mode === 'register' ? 'admin-login__tab--active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Buat Akun
            </button>
          </div>

          <div>
            <h2 className="admin-login__form-title">
              {mode === 'login' ? 'Masuk ke Dashboard' : 'Buat Akun Administrator'}
            </h2>
            <p className="admin-login__form-sub">
              {mode === 'login'
                ? 'Masukkan username dan password Anda untuk melanjutkan.'
                : 'Daftarkan akun baru untuk mengakses panel pengelolaan.'}
            </p>
          </div>

          {mode === 'register' && (
            <div>
              <label className="calc-label" style={{ marginBottom: 6 }} htmlFor="register-name">
                Nama Lengkap
              </label>
              <div className="admin-login__input-wrap">
                <UserPlus size={16} className="admin-login__input-icon" />
                <input
                  id="register-name"
                  type="text"
                  className="admin-login__input"
                  placeholder="Masukkan nama lengkap..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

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
                placeholder="Masukkan username..."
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
                placeholder={mode === 'register' ? 'Minimal 6 karakter...' : 'Masukkan password...'}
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

          {mode === 'register' && (
            <div>
              <label className="calc-label" style={{ marginBottom: 6 }} htmlFor="register-confirm">
                Konfirmasi Password
              </label>
              <div className="admin-login__input-wrap">
                <Lock size={16} className="admin-login__input-icon" />
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="admin-login__input"
                  placeholder="Ulangi password..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {error && <div className="admin-login__error">{error}</div>}

          <button type="submit" className="btn-primary" style={{ padding: '0.85rem 1.25rem' }} disabled={loading}>
            {mode === 'login' ? <ShieldCheck size={18} /> : <UserPlus size={18} />}
            {loading
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk ke Dashboard'
              : 'Buat Akun & Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
