import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryAll, queryOne, execute } from '../db/database.js';
import { JWT_SECRET, requireAuth } from '../middleware/authJwt.js';

const router = Router();

router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
    }
    const user = await queryOne('SELECT * FROM users WHERE username = ?', [String(username).trim()]);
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
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Gagal memproses login.' });
  }
});

router.post('/auth/register', async (req, res) => {
  try {
    const { name, username, password, confirmPassword } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanUsername = String(username || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanName || !cleanUsername || !rawPassword) {
      return res.status(400).json({ success: false, message: 'Nama lengkap, username, dan password wajib diisi.' });
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username minimal 3 karakter (huruf kecil, angka, titik, garis bawah, atau hubung).'
      });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter.' });
    }
    if (confirmPassword !== undefined && rawPassword !== String(confirmPassword)) {
      return res.status(400).json({ success: false, message: 'Konfirmasi password tidak cocok.' });
    }

    const existing = await queryOne('SELECT id FROM users WHERE username = ?', [cleanUsername]);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Username sudah digunakan. Silakan pilih username lain.' });
    }

    const hash = bcrypt.hashSync(rawPassword, 10);
    const id = await execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      [cleanName, cleanUsername, hash, 'admin']
    );

    const user = { id, name: cleanName, username: cleanUsername, role: 'admin' };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '12h' });

    return res.status(201).json({ success: true, token, user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Gagal membuat akun.' });
  }
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.get('/admin/users', requireAuth, async (_req, res) => {
  try {
    const users = await queryAll(
      `SELECT id, name, username, role, DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM users
       ORDER BY id ASC`
    );
    return res.json({ success: true, data: users });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/admin/users', requireAuth, async (req, res) => {
  try {
    const { name, username, password, role = 'admin' } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanUsername = String(username || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanName || !cleanUsername || !rawPassword) {
      return res.status(400).json({ success: false, message: 'Nama, username, dan password wajib diisi.' });
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({ success: false, message: 'Format username minimal 3 karakter alfanumerik.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter.' });
    }

    const existing = await queryOne('SELECT id FROM users WHERE username = ?', [cleanUsername]);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Username sudah terdaftar.' });
    }

    const hash = bcrypt.hashSync(rawPassword, 10);
    const id = await execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      [cleanName, cleanUsername, hash, String(role || 'admin')]
    );
    const created = await queryOne(
      "SELECT id, name, username, role, DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at FROM users WHERE id = ?",
      [id]
    );
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/users/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM users WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    const { name, username, password, role } = req.body || {};
    const cleanName = String(name ?? existing.name).trim();
    const cleanUsername = String(username ?? existing.username).trim().toLowerCase();

    if (!cleanName || !cleanUsername) {
      return res.status(400).json({ success: false, message: 'Nama dan username tidak boleh kosong.' });
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({ success: false, message: 'Format username minimal 3 karakter alfanumerik.' });
    }

    const duplicate = await queryOne('SELECT id FROM users WHERE username = ? AND id <> ?', [cleanUsername, id]);
    if (duplicate) {
      return res.status(409).json({ success: false, message: 'Username sudah digunakan akun lain.' });
    }

    let nextHash = existing.password_hash;
    if (password !== undefined && String(password).trim() !== '') {
      if (String(password).length < 6) {
        return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter.' });
      }
      nextHash = bcrypt.hashSync(String(password), 10);
    }

    const nextRole = String(role ?? existing.role);
    await execute(
      'UPDATE users SET name = ?, username = ?, password_hash = ?, role = ? WHERE id = ?',
      [cleanName, cleanUsername, nextHash, nextRole, id]
    );

    const updated = await queryOne(
      "SELECT id, name, username, role, DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at FROM users WHERE id = ?",
      [id]
    );

    let refreshedToken = null;
    if (req.user.id === id) {
      refreshedToken = jwt.sign(
        { id: updated.id, username: updated.username, name: updated.name, role: updated.role },
        JWT_SECRET,
        { expiresIn: '12h' }
      );
    }

    return res.json({ success: true, data: updated, token: refreshedToken });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/admin/users/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id === id) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang digunakan login.' });
    }
    const totalRow = await queryOne('SELECT COUNT(*) AS count FROM users');
    if (Number(totalRow?.count || 0) <= 1) {
      return res.status(400).json({ success: false, message: 'Minimal harus ada 1 akun administrator aktif.' });
    }
    await execute('DELETE FROM users WHERE id = ?', [id]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/admin/overview', requireAuth, async (_req, res) => {
  try {
    const logs = await queryAll(
      `SELECT l.id, l.registration_mode, l.extra_t_count, l.total_amount,
              DATE_FORMAT(l.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
              c.name AS case_name, c.category AS case_category,
              pw.kelurahan AS p_kelurahan, pw.kecamatan AS p_kecamatan,
              tw.kelurahan AS t_kelurahan, tw.kecamatan AS t_kecamatan
       FROM calculation_logs l
       JOIN case_types c ON l.case_type_id = c.id
       LEFT JOIN wilayah_kelurahan pw ON l.p_wilayah_id = pw.id
       LEFT JOIN wilayah_kelurahan tw ON l.t_wilayah_id = tw.id
       ORDER BY l.id DESC
       LIMIT 100`
    );

    const byCaseType = await queryAll(
      `SELECT c.name, COUNT(l.id) AS total_count, COALESCE(AVG(l.total_amount), 0) AS avg_amount
       FROM case_types c
       LEFT JOIN calculation_logs l ON c.id = l.case_type_id
       GROUP BY c.id, c.name, c.sort_order
       ORDER BY total_count DESC, c.sort_order ASC`
    );

    res.json({ success: true, data: { logs, byCaseType } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/cost-components/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, amount, description } = req.body || {};
    const existing = await queryOne('SELECT * FROM cost_components WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Komponen biaya tidak ditemukan.' });
    }
    const numAmount = Math.max(0, Number(amount));
    if (Number.isNaN(numAmount)) {
      return res.status(400).json({ success: false, message: 'Nominal biaya harus berupa angka.' });
    }
    await execute(
      `UPDATE cost_components
       SET name = ?, amount = ?, description = ?, updated_at = NOW()
       WHERE id = ?`,
      [name ?? existing.name, numAmount, description ?? existing.description, id]
    );
    return res.json({ success: true, data: await queryOne('SELECT * FROM cost_components WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/radius-zones/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { zone_name, tarif_panggilan, description } = req.body || {};
    const existing = await queryOne('SELECT * FROM radius_zones WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Zona radius tidak ditemukan.' });
    }
    const tarif = Math.max(0, Number(tarif_panggilan));
    if (Number.isNaN(tarif)) {
      return res.status(400).json({ success: false, message: 'Tarif panggilan harus berupa angka.' });
    }
    await execute(
      'UPDATE radius_zones SET zone_name = ?, tarif_panggilan = ?, description = ? WHERE id = ?',
      [zone_name ?? existing.zone_name, tarif, description ?? existing.description, id]
    );
    return res.json({ success: true, data: await queryOne('SELECT * FROM radius_zones WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/wilayah/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { radius_zone_id, notes } = req.body || {};
    const existing = await queryOne('SELECT * FROM wilayah_kelurahan WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Wilayah tidak ditemukan.' });
    }
    await execute(
      'UPDATE wilayah_kelurahan SET radius_zone_id = ?, notes = ? WHERE id = ?',
      [Number(radius_zone_id ?? existing.radius_zone_id), notes ?? existing.notes, id]
    );
    return res.json({ success: true, data: await queryOne('SELECT * FROM wilayah_kelurahan WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/admin/case-types', requireAuth, async (req, res) => {
  try {
    const { name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, description } = req.body || {};
    if (!name || !category) {
      return res.status(400).json({ success: false, message: 'Nama dan kategori perkara wajib diisi.' });
    }
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-4);
    const id = await execute(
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
    return res.status(201).json({ success: true, data: await queryOne('SELECT * FROM case_types WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/case-types/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM case_types WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Jenis perkara tidak ditemukan.' });
    }
    const { name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, description } = req.body || {};
    const cat = category ?? existing.category;
    await execute(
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
    return res.json({ success: true, data: await queryOne('SELECT * FROM case_types WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/admin/case-types/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await execute('UPDATE case_types SET is_active = 0 WHERE id = ?', [id]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/admin/announcements', requireAuth, async (req, res) => {
  try {
    const { title, category, excerpt, content, doc_number, published_at } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Judul dan isi pengumuman wajib diisi.' });
    }
    const id = await execute(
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
    return res.status(201).json({ success: true, data: await queryOne('SELECT * FROM announcements WHERE id = ?', [id]) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/admin/announcements/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await execute('UPDATE announcements SET is_active = 0 WHERE id = ?', [id]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/admin/settings', requireAuth, async (req, res) => {
  try {
    const updates = req.body || {};
    for (const [key, value] of Object.entries(updates)) {
      const exists = await queryOne('SELECT `key` FROM site_settings WHERE `key` = ?', [key]);
      if (exists) {
        await execute('UPDATE site_settings SET `value` = ? WHERE `key` = ?', [String(value), key]);
      } else {
        await execute('INSERT INTO site_settings (`key`, `value`) VALUES (?, ?)', [key, String(value)]);
      }
    }
    const rows = await queryAll('SELECT `key`, `value` FROM site_settings');
    const map = {};
    for (const r of rows) map[r.key] = r.value;
    return res.json({ success: true, data: map });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
