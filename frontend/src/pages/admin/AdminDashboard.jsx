import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  LogOut,
  Save,
  Plus,
  Trash2,
  BarChart3,
  MapPin,
  Coins,
  Scale,
  Settings,
  Home,
  UserCog,
  Pencil,
  UserPlus
} from 'lucide-react';
import { api, formatRupiah } from '../../services/api';
import { useAppData } from '../../context/AppDataContext';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    costComponents,
    radiusZones,
    wilayah,
    caseTypes,
    announcements,
    settings,
    refreshBootstrap
  } = useAppData();

  const validTabs = ['overview', 'radius', 'components', 'cases', 'settings', 'accounts'];
  const tabParam = searchParams.get('tab');
  const tab = validTabs.includes(tabParam) ? tabParam : 'overview';
  const setTab = (nextTab) => setSearchParams({ tab: nextTab });

  const [overview, setOverview] = useState({ logs: [], byCaseType: [] });
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('panjar_admin_user') || 'null');
    } catch {
      return null;
    }
  });
  const [usersList, setUsersList] = useState([]);
  const [profileForm, setProfileForm] = useState({ name: '', username: '', password: '' });
  const [newUserForm, setNewUserForm] = useState({ name: '', username: '', password: '', role: 'admin' });
  const [editingUser, setEditingUser] = useState(null);

  const [radiusEdits, setRadiusEdits] = useState({});
  const [compEdits, setCompEdits] = useState({});
  const [settingsForm, setSettingsForm] = useState({});
  const [newCase, setNewCase] = useState({
    name: '',
    category: 'gugatan',
    default_p_calls: 2,
    default_t_calls: 3,
    has_pbt: true,
    has_ikrar: false,
    description: ''
  });
  const [newAnn, setNewAnn] = useState({
    title: '',
    category: 'sk',
    doc_number: '',
    content: ''
  });

  const showNotice = (msg) => {
    setErrorMsg('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 3200);
  };

  const showError = (msg) => {
    setNotice('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  const loadUsers = async () => {
    const res = await api.get('/admin/users');
    if (res.data?.success) {
      setUsersList(res.data.data);
    }
  };

  useEffect(() => {
    document.title = 'Admin Dashboard | Kalkulator Panjar PA Kota Cimahi';
    const token = localStorage.getItem('panjar_admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    Promise.all([api.get('/admin/overview'), api.get('/auth/me'), api.get('/admin/users')])
      .then(([ovRes, meRes, usersRes]) => {
        if (ovRes.data?.success) setOverview(ovRes.data.data);
        if (meRes.data?.success) {
          setCurrentUser(meRes.data.user);
          localStorage.setItem('panjar_admin_user', JSON.stringify(meRes.data.user));
          setProfileForm({
            name: meRes.data.user.name || '',
            username: meRes.data.user.username || '',
            password: ''
          });
        }
        if (usersRes.data?.success) setUsersList(usersRes.data.data);
      })
      .catch(() => {
        localStorage.removeItem('panjar_admin_token');
        navigate('/admin/login');
      });
  }, [navigate]);

  useEffect(() => {
    const rObj = {};
    for (const r of radiusZones) rObj[r.id] = r.tarif_panggilan;
    setRadiusEdits(rObj);
  }, [radiusZones]);

  useEffect(() => {
    const cObj = {};
    for (const c of costComponents) cObj[c.id] = c.amount;
    setCompEdits(cObj);
  }, [costComponents]);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const handleSaveRadius = async (rz) => {
    try {
      await api.put(`/admin/radius-zones/${rz.id}`, {
        zone_name: rz.zone_name,
        tarif_panggilan: Number(radiusEdits[rz.id]),
        description: rz.description
      });
      await refreshBootstrap({ silent: true });
      showNotice(`Tarif ${rz.zone_name} berhasil diperbarui.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal memperbarui tarif radius.');
    }
  };

  const handleChangeWilayahZone = async (w, newZoneId) => {
    try {
      await api.put(`/admin/wilayah/${w.id}`, {
        radius_zone_id: Number(newZoneId),
        notes: w.notes
      });
      await refreshBootstrap({ silent: true });
      showNotice(`Zona radius Kelurahan ${w.kelurahan} diperbarui.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal memperbarui zona radius kelurahan.');
    }
  };

  const handleSaveComponent = async (comp) => {
    try {
      await api.put(`/admin/cost-components/${comp.id}`, {
        name: comp.name,
        amount: Number(compEdits[comp.id]),
        description: comp.description
      });
      await refreshBootstrap({ silent: true });
      showNotice(`Komponen "${comp.name}" berhasil diperbarui.`);
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal memperbarui komponen biaya.');
    }
  };

  const handleAddCaseType = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/case-types', newCase);
      setNewCase({
        name: '',
        category: 'gugatan',
        default_p_calls: 2,
        default_t_calls: 3,
        has_pbt: true,
        has_ikrar: false,
        description: ''
      });
      await refreshBootstrap({ silent: true });
      showNotice('Jenis perkara baru berhasil ditambahkan.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menambahkan jenis perkara.');
    }
  };

  const handleDeleteCaseType = async (id) => {
    try {
      await api.delete(`/admin/case-types/${id}`);
      await refreshBootstrap({ silent: true });
      showNotice('Jenis perkara dinonaktifkan.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menghapus jenis perkara.');
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/announcements', newAnn);
      setNewAnn({ title: '', category: 'sk', doc_number: '', content: '' });
      await refreshBootstrap({ silent: true });
      showNotice('Pengumuman / SK berhasil diterbitkan.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menerbitkan pengumuman.');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      await api.delete(`/admin/announcements/${id}`);
      await refreshBootstrap({ silent: true });
      showNotice('Pengumuman dihapus.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menghapus pengumuman.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/settings', settingsForm);
      await refreshBootstrap({ silent: true });
      showNotice('Pengaturan website berhasil disimpan.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menyimpan pengaturan.');
    }
  };

  const handleUpdateOwnProfile = async (e) => {
    e.preventDefault();
    if (!currentUser?.id) return;
    try {
      const payload = {
        name: profileForm.name,
        username: profileForm.username
      };
      if (profileForm.password.trim()) {
        payload.password = profileForm.password;
      }
      const res = await api.put(`/admin/users/${currentUser.id}`, payload);
      if (res.data?.success) {
        if (res.data.token) {
          localStorage.setItem('panjar_admin_token', res.data.token);
        }
        localStorage.setItem('panjar_admin_user', JSON.stringify(res.data.data));
        setCurrentUser(res.data.data);
        setProfileForm((p) => ({ ...p, password: '' }));
        await loadUsers();
        showNotice('Profil & custom akun Anda berhasil diperbarui.');
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal memperbarui akun.');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', newUserForm);
      setNewUserForm({ name: '', username: '', password: '', role: 'admin' });
      await loadUsers();
      showNotice('Akun administrator baru berhasil dibuat.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal membuat akun baru.');
    }
  };

  const handleSaveEditedUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const payload = {
        name: editingUser.name,
        username: editingUser.username,
        role: editingUser.role
      };
      if (editingUser.password && editingUser.password.trim()) {
        payload.password = editingUser.password;
      }
      const res = await api.put(`/admin/users/${editingUser.id}`, payload);
      if (res.data?.success) {
        if (editingUser.id === currentUser?.id) {
          if (res.data.token) localStorage.setItem('panjar_admin_token', res.data.token);
          localStorage.setItem('panjar_admin_user', JSON.stringify(res.data.data));
          setCurrentUser(res.data.data);
          setProfileForm({ name: res.data.data.name, username: res.data.data.username, password: '' });
        }
        setEditingUser(null);
        await loadUsers();
        showNotice('Data akun berhasil di-custom.');
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal memperbarui akun.');
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      await loadUsers();
      showNotice('Akun berhasil dihapus.');
    } catch (err) {
      showError(err.response?.data?.message || 'Gagal menghapus akun.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('panjar_admin_token');
    localStorage.removeItem('panjar_admin_user');
    navigate('/admin/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-bg)' }}>
      <header
        style={{
          background: 'linear-gradient(135deg, #0d3311, #1b5e20)',
          color: '#ffffff',
          padding: '1rem 1.5rem',
          borderBottom: '3px solid var(--gold-500)'
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <img
              src="/images/logo-pa-cimahi.png"
              alt="Logo PA Cimahi"
              width="40"
              height="46"
              style={{ objectFit: 'contain' }}
            />
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem' }}>Admin Dashboard — Kalkulator Panjar</h1>
              <div style={{ fontSize: '0.78rem', color: 'var(--gold-300)' }}>
                Pengadilan Agama Kota Cimahi Kelas IA
                {currentUser?.name ? ` • Masuk sebagai ${currentUser.name} (${currentUser.username})` : ''}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="button" className="btn-outline" onClick={() => navigate('/')}>
              <Home size={15} /> Lihat Website
            </button>
            <button type="button" className="btn-gold" onClick={handleLogout}>
              <LogOut size={15} /> Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
        {notice && (
          <div
            style={{
              background: '#dcfce7',
              border: '1px solid #22c55e',
              color: '#14532d',
              padding: '0.8rem 1rem',
              borderRadius: 10,
              marginBottom: '1.25rem',
              fontWeight: 600
            }}
          >
            {notice}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #ef4444',
              color: '#991b1b',
              padding: '0.8rem 1rem',
              borderRadius: 10,
              marginBottom: '1.25rem',
              fontWeight: 600
            }}
          >
            {errorMsg}
          </div>
        )}

        <div className="news-filters" style={{ justifyContent: 'flex-start', marginBottom: '1.75rem' }}>
          {[
            { id: 'overview', label: 'Ringkasan & Riwayat', icon: BarChart3 },
            { id: 'radius', label: 'Tarif Radius & Kelurahan', icon: MapPin },
            { id: 'components', label: 'Komponen Biaya', icon: Coins },
            { id: 'cases', label: 'Jenis Perkara', icon: Scale },
            { id: 'settings', label: 'SK & Pengaturan', icon: Settings },
            { id: 'accounts', label: 'Kelola Akun', icon: UserCog }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={`news-filter-btn ${tab === t.id ? 'news-filter-btn--active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setTab(t.id)}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="stats-section__grid">
              {overview.byCaseType.slice(0, 6).map((row) => (
                <div key={row.name} className="survey-card">
                  <div className="survey-card__title">{row.name.toUpperCase()}</div>
                  <div className="survey-card__score" style={{ fontSize: '1.8rem' }}>
                    {row.total_count}x Hitung
                  </div>
                  <div className="survey-card__grade">
                    Rata-rata: {formatRupiah(row.avg_amount)}
                  </div>
                </div>
              ))}
            </div>

            <div className="cms-table-responsive">
              <table className="cms-content-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Jenis Perkara</th>
                    <th>Jalur</th>
                    <th>Penggugat/Pemohon</th>
                    <th>Tergugat/Termohon</th>
                    <th>Total Estimasi</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.logs.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--gray-500)' }}>
                        Belum ada riwayat perhitungan panjar.
                      </td>
                    </tr>
                  ) : (
                    overview.logs.map((log) => (
                      <tr key={log.id}>
                        <td>{log.created_at}</td>
                        <td><strong>{log.case_name}</strong></td>
                        <td><span className="news-card__badge">{log.registration_mode}</span></td>
                        <td>{log.p_kelurahan || '-'}</td>
                        <td>{log.t_kelurahan || '-'}</td>
                        <td><strong>{formatRupiah(log.total_amount)}</strong></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'radius' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="cms-table-responsive">
              <table className="cms-content-table">
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Zona Radius</th>
                    <th>Tarif Panggilan (Rp)</th>
                    <th>Keterangan</th>
                    <th>Simpan</th>
                  </tr>
                </thead>
                <tbody>
                  {radiusZones.map((rz) => (
                    <tr key={rz.id}>
                      <td><code>{rz.zone_code}</code></td>
                      <td><strong>{rz.zone_name}</strong></td>
                      <td>
                        <input
                          type="number"
                          className="calc-input"
                          style={{ maxWidth: 160 }}
                          value={radiusEdits[rz.id] ?? rz.tarif_panggilan}
                          onChange={(e) =>
                            setRadiusEdits((prev) => ({ ...prev, [rz.id]: e.target.value }))
                          }
                        />
                      </td>
                      <td>{rz.description}</td>
                      <td>
                        <button type="button" className="btn-primary" onClick={() => handleSaveRadius(rz)}>
                          <Save size={14} /> Simpan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cms-table-responsive">
              <table className="cms-content-table">
                <thead>
                  <tr>
                    <th>Kecamatan</th>
                    <th>Kelurahan</th>
                    <th>Pemetaan Zona Radius</th>
                  </tr>
                </thead>
                <tbody>
                  {wilayah.map((w) => (
                    <tr key={w.id}>
                      <td>{w.kecamatan}</td>
                      <td><strong>{w.kelurahan}</strong></td>
                      <td>
                        <select
                          className="calc-select"
                          style={{ maxWidth: 260 }}
                          value={w.radius_zone_id}
                          onChange={(e) => handleChangeWilayahZone(w, e.target.value)}
                        >
                          {radiusZones.map((rz) => (
                            <option key={rz.id} value={rz.id}>
                              {rz.zone_name} ({formatRupiah(rz.tarif_panggilan)})
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'components' && (
          <div className="cms-table-responsive">
            <table className="cms-content-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Komponen</th>
                  <th>Nominal (Rp)</th>
                  <th>Deskripsi</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {costComponents.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.code}</code></td>
                    <td><strong>{c.name}</strong></td>
                    <td>
                      <input
                        type="number"
                        className="calc-input"
                        style={{ maxWidth: 160 }}
                        value={compEdits[c.id] ?? c.amount}
                        onChange={(e) =>
                          setCompEdits((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                      />
                    </td>
                    <td>{c.description}</td>
                    <td>
                      <button type="button" className="btn-primary" onClick={() => handleSaveComponent(c)}>
                        <Save size={14} /> Simpan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'cases' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <form
              onSubmit={handleAddCaseType}
              className="survey-card"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}
            >
              <input
                type="text"
                className="calc-input"
                placeholder="Nama Jenis Perkara"
                value={newCase.name}
                onChange={(e) => setNewCase((p) => ({ ...p, name: e.target.value }))}
                required
              />
              <select
                className="calc-select"
                value={newCase.category}
                onChange={(e) => setNewCase((p) => ({ ...p, category: e.target.value }))}
              >
                <option value="gugatan">Gugatan (Contentiosa)</option>
                <option value="permohonan">Permohonan (Voluntair)</option>
              </select>
              <input
                type="number"
                className="calc-input"
                placeholder="Jml Panggil P"
                value={newCase.default_p_calls}
                onChange={(e) => setNewCase((p) => ({ ...p, default_p_calls: e.target.value }))}
              />
              <input
                type="number"
                className="calc-input"
                placeholder="Jml Panggil T"
                value={newCase.default_t_calls}
                onChange={(e) => setNewCase((p) => ({ ...p, default_t_calls: e.target.value }))}
              />
              <input
                type="text"
                className="calc-input"
                placeholder="Deskripsi singkat"
                value={newCase.description}
                onChange={(e) => setNewCase((p) => ({ ...p, description: e.target.value }))}
              />
              <button type="submit" className="btn-primary">
                <Plus size={16} /> Tambah Perkara
              </button>
            </form>

            <div className="cms-table-responsive">
              <table className="cms-content-table">
                <thead>
                  <tr>
                    <th>Jenis Perkara</th>
                    <th>Kategori</th>
                    <th>Panggilan P / T</th>
                    <th>PBT / Ikrar</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {caseTypes.map((ct) => (
                    <tr key={ct.id}>
                      <td>
                        <strong>{ct.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)' }}>{ct.description}</div>
                      </td>
                      <td><span className="news-card__badge">{ct.category}</span></td>
                      <td>{ct.default_p_calls}x / {ct.default_t_calls}x</td>
                      <td>
                        {ct.has_pbt ? 'PBT' : '-'} {ct.has_ikrar ? '+ Ikrar Talak' : ''}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ color: 'var(--error)', borderColor: '#fecaca' }}
                          onClick={() => handleDeleteCaseType(ct.id)}
                        >
                          <Trash2 size={14} /> Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
            <form onSubmit={handleSaveSettings} className="survey-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <h3 style={{ margin: 0, color: 'var(--primary-950)' }}>Pengaturan Umum & Ticker</h3>
              <label className="calc-label">Referensi SK Panjar</label>
              <input
                type="text"
                className="calc-input"
                value={settingsForm.sk_reference || ''}
                onChange={(e) => setSettingsForm((p) => ({ ...p, sk_reference: e.target.value }))}
              />
              <label className="calc-label">Teks Ticker Pengumuman Berjalan</label>
              <textarea
                rows="3"
                className="calc-input"
                value={settingsForm.ticker_text || ''}
                onChange={(e) => setSettingsForm((p) => ({ ...p, ticker_text: e.target.value }))}
              />
              <label className="calc-label">Jam Layanan PTSP</label>
              <input
                type="text"
                className="calc-input"
                value={settingsForm.service_hours || ''}
                onChange={(e) => setSettingsForm((p) => ({ ...p, service_hours: e.target.value }))}
              />
              <button type="submit" className="btn-primary">
                <Save size={16} /> Simpan Pengaturan
              </button>
            </form>

            <div className="survey-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <h3 style={{ margin: 0, color: 'var(--primary-950)' }}>Terbitkan Pengumuman / SK Baru</h3>
              <form onSubmit={handleAddAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <input
                  type="text"
                  className="calc-input"
                  placeholder="Judul Pengumuman / SK"
                  value={newAnn.title}
                  onChange={(e) => setNewAnn((p) => ({ ...p, title: e.target.value }))}
                  required
                />
                <input
                  type="text"
                  className="calc-input"
                  placeholder="Nomor Dokumen / SK (opsional)"
                  value={newAnn.doc_number}
                  onChange={(e) => setNewAnn((p) => ({ ...p, doc_number: e.target.value }))}
                />
                <textarea
                  rows="3"
                  className="calc-input"
                  placeholder="Isi pengumuman lengkap..."
                  value={newAnn.content}
                  onChange={(e) => setNewAnn((p) => ({ ...p, content: e.target.value }))}
                  required
                />
                <button type="submit" className="btn-primary">
                  <Plus size={16} /> Tambah Pengumuman
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 8 }}>
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.55rem 0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: 8
                    }}
                  >
                    <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{a.title}</span>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '4px 8px', color: 'var(--error)' }}
                      onClick={() => handleDeleteAnnouncement(a.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'accounts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
              <form
                onSubmit={handleUpdateOwnProfile}
                className="survey-card"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
              >
                <h3 style={{ margin: 0, color: 'var(--primary-950)' }}>Custom Akun Saya</h3>
                <label className="calc-label">Nama Lengkap</label>
                <input
                  type="text"
                  className="calc-input"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <label className="calc-label">Username</label>
                <input
                  type="text"
                  className="calc-input"
                  value={profileForm.username}
                  onChange={(e) => setProfileForm((p) => ({ ...p, username: e.target.value }))}
                  required
                />
                <label className="calc-label">Password Baru (kosongkan jika tidak diubah)</label>
                <input
                  type="password"
                  className="calc-input"
                  placeholder="Minimal 6 karakter..."
                  value={profileForm.password}
                  onChange={(e) => setProfileForm((p) => ({ ...p, password: e.target.value }))}
                />
                <button type="submit" className="btn-primary">
                  <Save size={16} /> Simpan Perubahan Akun
                </button>
              </form>

              <form
                onSubmit={handleCreateUser}
                className="survey-card"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
              >
                <h3 style={{ margin: 0, color: 'var(--primary-950)' }}>Buat Akun Baru</h3>
                <label className="calc-label">Nama Lengkap</label>
                <input
                  type="text"
                  className="calc-input"
                  placeholder="Nama petugas / admin..."
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <label className="calc-label">Username</label>
                <input
                  type="text"
                  className="calc-input"
                  placeholder="Username login..."
                  value={newUserForm.username}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, username: e.target.value }))}
                  required
                />
                <label className="calc-label">Password</label>
                <input
                  type="password"
                  className="calc-input"
                  placeholder="Minimal 6 karakter..."
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm((p) => ({ ...p, password: e.target.value }))}
                  required
                />
                <button type="submit" className="btn-primary">
                  <UserPlus size={16} /> Buat Akun Admin
                </button>
              </form>
            </div>

            {editingUser && (
              <form
                onSubmit={handleSaveEditedUser}
                className="survey-card"
                style={{
                  border: '2px solid var(--gold-500)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: '0.85rem',
                  alignItems: 'end'
                }}
              >
                <div>
                  <label className="calc-label">Custom Nama</label>
                  <input
                    type="text"
                    className="calc-input"
                    value={editingUser.name}
                    onChange={(e) => setEditingUser((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="calc-label">Custom Username</label>
                  <input
                    type="text"
                    className="calc-input"
                    value={editingUser.username}
                    onChange={(e) => setEditingUser((p) => ({ ...p, username: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="calc-label">Reset Password (Opsional)</label>
                  <input
                    type="password"
                    className="calc-input"
                    placeholder="Kosongkan jika tetap..."
                    value={editingUser.password || ''}
                    onChange={(e) => setEditingUser((p) => ({ ...p, password: e.target.value }))}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                    <Save size={15} /> Simpan
                  </button>
                  <button type="button" className="btn-outline" onClick={() => setEditingUser(null)}>
                    Batal
                  </button>
                </div>
              </form>
            )}

            <div className="cms-table-responsive">
              <table className="cms-content-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Dibuat</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        {u.id === currentUser?.id && (
                          <span className="news-card__badge" style={{ marginLeft: 8 }}>
                            Aktif
                          </span>
                        )}
                      </td>
                      <td><code>{u.username}</code></td>
                      <td>{u.role}</td>
                      <td>{u.created_at}</td>
                      <td style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setEditingUser({ ...u, password: '' })}
                        >
                          <Pencil size={14} /> Custom
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ color: 'var(--error)', borderColor: '#fecaca' }}
                            onClick={() => handleDeleteUser(u.id)}
                          >
                            <Trash2 size={14} /> Hapus
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
