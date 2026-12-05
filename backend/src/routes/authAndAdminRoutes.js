import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryAll, queryOne, execute, persist } from '../db/database.js';
import { JWT_SECRET, requireAuth } from '../middleware/authJwt.js';

const router = Router();

router.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
  }
  const user = queryOne('SELECT * FROM users WHERE username = ?', [String(username).trim()]);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ success: false, message: 'Username atau password salah.' });
  }
  const token = jwt.sign(
    { id: user.id, username: user.username, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
  return res.json({
    success: true,
    token,
    user: { id: user.id, name: user.name, username: user.username, role: user.role }
  });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

// Admin Overview & Calculation Logs
router.get('/admin/overview', requireAuth, (_req, res) => {
  const logs = queryAll(
    `SELECT l.id, l.registration_mode, l.extra_t_count, l.total_amount, l.created_at,
            c.name as case_name, c.category as case_category,
            pw.kelurahan as p_kelurahan, pw.kecamatan as p_kecamatan,
            tw.kelurahan as t_kelurahan, tw.kecamatan as t_kecamatan
     FROM calculation_logs l
     JOIN case_types c ON l.case_type_id = c.id
     LEFT JOIN wilayah_kelurahan pw ON l.p_wilayah_id = pw.id
     LEFT JOIN wilayah_kelurahan tw ON l.t_wilayah_id = tw.id
     ORDER BY l.id DESC
     LIMIT 100`
  );

  const byCaseType = queryAll(
    `SELECT c.name, COUNT(l.id) as total_count, COALESCE(AVG(l.total_amount), 0) as avg_amount
     FROM case_types c
     LEFT JOIN calculation_logs l ON c.id = l.case_type_id
     GROUP BY c.id
     ORDER BY total_count DESC, c.sort_order ASC`
  );

  res.json({ success: true, data: { logs, byCaseType } });
});

// Update fixed cost component
router.put('/admin/cost-components/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const { name, amount, description } = req.body || {};
  const existing = queryOne('SELECT * FROM cost_components WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Komponen biaya tidak ditemukan.' });
  }
  const numAmount = Math.max(0, Number(amount));
  if (Number.isNaN(numAmount)) {
    return res.status(400).json({ success: false, message: 'Nominal biaya harus berupa angka.' });
  }
  execute(
    `UPDATE cost_components
     SET name = ?, amount = ?, description = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [name ?? existing.name, numAmount, description ?? existing.description, id]
  );
  return res.json({ success: true, data: queryOne('SELECT * FROM cost_components WHERE id = ?', [id]) });
});

// Update radius zone tarif
router.put('/admin/radius-zones/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const { zone_name, tarif_panggilan, description } = req.body || {};
  const existing = queryOne('SELECT * FROM radius_zones WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Zona radius tidak ditemukan.' });
  }
  const tarif = Math.max(0, Number(tarif_panggilan));
  if (Number.isNaN(tarif)) {
    return res.status(400).json({ success: false, message: 'Tarif panggilan harus berupa angka.' });
  }
  execute(
    'UPDATE radius_zones SET zone_name = ?, tarif_panggilan = ?, description = ? WHERE id = ?',
    [zone_name ?? existing.zone_name, tarif, description ?? existing.description, id]
  );
  return res.json({ success: true, data: queryOne('SELECT * FROM radius_zones WHERE id = ?', [id]) });
});

// Update wilayah radius mapping
router.put('/admin/wilayah/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const { radius_zone_id, notes } = req.body || {};
  const existing = queryOne('SELECT * FROM wilayah_kelurahan WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Wilayah tidak ditemukan.' });
  }
  execute(
    'UPDATE wilayah_kelurahan SET radius_zone_id = ?, notes = ? WHERE id = ?',
    [Number(radius_zone_id ?? existing.radius_zone_id), notes ?? existing.notes, id]
  );
  return res.json({ success: true, data: queryOne('SELECT * FROM wilayah_kelurahan WHERE id = ?', [id]) });
});

// Case types CRUD
router.post('/admin/case-types', requireAuth, (req, res) => {
  const { name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, description } = req.body || {};
  if (!name || !category) {
    return res.status(400).json({ success: false, message: 'Nama dan kategori perkara wajib diisi.' });
  }
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-4);
  const id = execute(
    `INSERT INTO case_types (slug, name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      name,
      category === 'permohonan' ? 'permohonan' : 'gugatan',
      Number(default_p_calls ?? 2),
      category === 'permohonan' ? 0 : Number(default_t_calls ?? 3),
      has_pbt ? 1 : 0,
      has_ikrar ? 1 : 0,
      description || ''
    ]
  );
  return res.status(201).json({ success: true, data: queryOne('SELECT * FROM case_types WHERE id = ?', [id]) });
});

router.put('/admin/case-types/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT * FROM case_types WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Jenis perkara tidak ditemukan.' });
  }
  const { name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, description } = req.body || {};
  const cat = category ?? existing.category;
  execute(
    `UPDATE case_types
     SET name = ?, category = ?, default_p_calls = ?, default_t_calls = ?, has_pbt = ?, has_ikrar = ?, description = ?
     WHERE id = ?`,
    [
      name ?? existing.name,
      cat,
      Number(default_p_calls ?? existing.default_p_calls),
      cat === 'permohonan' ? 0 : Number(default_t_calls ?? existing.default_t_calls),
      has_pbt !== undefined ? (has_pbt ? 1 : 0) : existing.has_pbt,
      has_ikrar !== undefined ? (has_ikrar ? 1 : 0) : existing.has_ikrar,
      description ?? existing.description,
      id
    ]
  );
  return res.json({ success: true, data: queryOne('SELECT * FROM case_types WHERE id = ?', [id]) });
});

router.delete('/admin/case-types/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  execute('UPDATE case_types SET is_active = 0 WHERE id = ?', [id]);
  return res.json({ success: true });
});

// Announcements CRUD
router.post('/admin/announcements', requireAuth, (req, res) => {
  const { title, category, excerpt, content, doc_number, published_at } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ success: false, message: 'Judul dan isi pengumuman wajib diisi.' });
  }
  const id = execute(
    `INSERT INTO announcements (title, category, excerpt, content, doc_number, published_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      title,
      category || 'pengumuman',
      excerpt || content.slice(0, 140),
      content,
      doc_number || '',
      published_at || new Date().toISOString().slice(0, 10)
    ]
  );
  return res.status(201).json({ success: true, data: queryOne('SELECT * FROM announcements WHERE id = ?', [id]) });
});

router.delete('/admin/announcements/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  execute('UPDATE announcements SET is_active = 0 WHERE id = ?', [id]);
  return res.json({ success: true });
});

// Site settings update
router.put('/admin/settings', requireAuth, (req, res) => {
  const updates = req.body || {};
  for (const [key, value] of Object.entries(updates)) {
    const exists = queryOne('SELECT key FROM site_settings WHERE key = ?', [key]);
    if (exists) {
      execute('UPDATE site_settings SET value = ? WHERE key = ?', [String(value), key], false);
    } else {
      execute('INSERT INTO site_settings (key, value) VALUES (?, ?)', [key, String(value)], false);
    }
  }
  persist();
  const rows = queryAll('SELECT key, value FROM site_settings');
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return res.json({ success: true, data: map });
});

export default router;
