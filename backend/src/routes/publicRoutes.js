import { Router } from 'express';
import { queryAll, queryOne } from '../db/database.js';
import { calculatePanjar } from '../services/calculatorService.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await queryOne('SELECT 1 AS ok');
    res.json({ success: true, status: 'ok', database: 'mysql', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, status: 'error', message: err.message });
  }
});

router.get('/bootstrap', async (_req, res) => {
  try {
    const settingsRows = await queryAll('SELECT `key`, `value` FROM site_settings');
    const settings = {};
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    const costComponents = await queryAll('SELECT * FROM cost_components WHERE is_active = 1 ORDER BY id ASC');
    const radiusZones = await queryAll('SELECT * FROM radius_zones ORDER BY sort_order ASC, id ASC');
    const wilayah = await queryAll(
      `SELECT w.*, r.zone_code, r.zone_name, r.tarif_panggilan
       FROM wilayah_kelurahan w
       JOIN radius_zones r ON w.radius_zone_id = r.id
       ORDER BY CASE
         WHEN w.kecamatan LIKE 'Cimahi%' THEN 1
         ELSE 2
       END, w.kecamatan ASC, w.kelurahan ASC`
    );
    const caseTypes = await queryAll('SELECT * FROM case_types WHERE is_active = 1 ORDER BY sort_order ASC, id ASC');
    const announcements = await queryAll(
      `SELECT id, title, category, excerpt, content, doc_number,
              DATE_FORMAT(published_at, '%Y-%m-%d') AS published_at, is_active
       FROM announcements
       WHERE is_active = 1
       ORDER BY published_at DESC, id DESC`
    );
    const totalSimulationsRow = await queryOne('SELECT COUNT(*) as count FROM calculation_logs');

    res.json({
      success: true,
      data: {
        settings,
        costComponents,
        radiusZones,
        wilayah,
        caseTypes,
        announcements,
        stats: {
          totalKelurahanCimahi: wilayah.filter((w) => w.kecamatan.startsWith('Cimahi')).length,
          totalKecamatanCimahi: 3,
          totalCaseTypes: caseTypes.length,
          totalSimulations: totalSimulationsRow ? Number(totalSimulationsRow.count) : 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Gagal memuat data server.' });
  }
});

router.post('/calculate', async (req, res) => {
  try {
    const {
      caseTypeId,
      registrationMode = 'reguler',
      pWilayahId,
      tWilayahId = null,
      extraTCount = 0
    } = req.body || {};

    if (!caseTypeId || !pWilayahId) {
      return res.status(400).json({
        success: false,
        message: 'Jenis perkara dan wilayah Penggugat/Pemohon wajib dipilih.'
      });
    }

    const result = await calculatePanjar({
      caseTypeId,
      registrationMode,
      pWilayahId,
      tWilayahId,
      extraTCount,
      saveLog: true
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message || 'Gagal menghitung panjar.' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      return res.json({ success: true, data: { wilayah: [], caseTypes: [], announcements: [] } });
    }
    const like = `%${q}%`;

    const wilayah = await queryAll(
      `SELECT w.id, w.kecamatan, w.kelurahan, w.notes, r.zone_code, r.zone_name, r.tarif_panggilan
       FROM wilayah_kelurahan w
       JOIN radius_zones r ON w.radius_zone_id = r.id
       WHERE LOWER(w.kelurahan) LIKE ? OR LOWER(w.kecamatan) LIKE ? OR LOWER(r.zone_name) LIKE ?
       LIMIT 10`,
      [like, like, like]
    );

    const caseTypes = await queryAll(
      `SELECT id, slug, name, category, description
       FROM case_types
       WHERE is_active = 1 AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)
       LIMIT 8`,
      [like, like]
    );

    const announcements = await queryAll(
      `SELECT id, title, category, excerpt, doc_number,
              DATE_FORMAT(published_at, '%Y-%m-%d') AS published_at
       FROM announcements
       WHERE is_active = 1 AND (LOWER(title) LIKE ? OR LOWER(content) LIKE ? OR LOWER(excerpt) LIKE ?)
       LIMIT 6`,
      [like, like, like]
    );

    return res.json({ success: true, data: { wilayah, caseTypes, announcements } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Gagal melakukan pencarian.' });
  }
});

export default router;
