import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'panjar.db');

let db = null;

export async function initDatabase() {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  createSchema();
  seedInitialData();
  persist();
  return db;
}

export function persist() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function execute(sql, params = [], shouldPersist = true) {
  db.run(sql, params);
  const lastIdRow = queryOne('SELECT last_insert_rowid() as id');
  if (shouldPersist) persist();
  return lastIdRow ? lastIdRow.id : null;
}

function createSchema() {
  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cost_components (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS radius_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      zone_code TEXT NOT NULL UNIQUE,
      zone_name TEXT NOT NULL,
      tarif_panggilan INTEGER NOT NULL,
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS wilayah_kelurahan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kecamatan TEXT NOT NULL,
      kelurahan TEXT NOT NULL,
      radius_zone_id INTEGER NOT NULL,
      notes TEXT,
      FOREIGN KEY (radius_zone_id) REFERENCES radius_zones(id)
    );

    CREATE TABLE IF NOT EXISTS case_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('gugatan', 'permohonan')),
      default_p_calls INTEGER NOT NULL DEFAULT 2,
      default_t_calls INTEGER NOT NULL DEFAULT 3,
      has_pbt INTEGER NOT NULL DEFAULT 1,
      has_ikrar INTEGER NOT NULL DEFAULT 0,
      icon TEXT NOT NULL DEFAULT 'Scale',
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'pengumuman',
      excerpt TEXT,
      content TEXT NOT NULL,
      doc_number TEXT,
      published_at TEXT NOT NULL DEFAULT (date('now')),
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS calculation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_type_id INTEGER NOT NULL,
      registration_mode TEXT NOT NULL,
      p_wilayah_id INTEGER,
      t_wilayah_id INTEGER,
      extra_t_count INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      breakdown_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (case_type_id) REFERENCES case_types(id)
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedInitialData() {
  const userCount = queryOne('SELECT COUNT(*) as count FROM users');
  if (!userCount || userCount.count === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Administrator PA Cimahi', 'admin', hash, 'admin'],
      false
    );
  }

  const compCount = queryOne('SELECT COUNT(*) as count FROM cost_components');
  if (!compCount || compCount.count === 0) {
    const components = [
      ['PENDAFTARAN', 'Biaya Pendaftaran (PNBP)', 30000, 'Biaya pendaftaran perkara baru sesuai PP No. 5 Tahun 2019'],
      ['PROSES', 'Biaya Proses / ATK Perkara', 75000, 'Biaya pengelolaan berkas administrasi persidangan (dapat disesuaikan dengan SK PA Cimahi)'],
      ['PNBP_PANGGILAN', 'PNBP Relaas Panggilan Pertama', 10000, 'Tarif PNBP per panggilan pertama masing-masing pihak'],
      ['PNBP_PBT', 'PNBP Pemberitahuan Isi Putusan', 10000, 'Tarif PNBP pemberitahuan putusan kepada para pihak'],
      ['REDAKSI', 'Biaya Redaksi', 10000, 'Biaya hak redaksi atas putusan/penetapan'],
      ['METERAI', 'Biaya Meterai', 10000, 'Bea meterai pengesahan produk pengadilan']
    ];
    for (const c of components) {
      execute(
        'INSERT INTO cost_components (code, name, amount, description) VALUES (?, ?, ?, ?)',
        c,
        false
      );
    }
  }

  const radiusCount = queryOne('SELECT COUNT(*) as count FROM radius_zones');
  if (!radiusCount || radiusCount.count === 0) {
    const zones = [
      ['R1', 'Radius I', 90000, 'Wilayah terdekat dari Kantor PA Kota Cimahi (Jl. Baros, Utama)', 1],
      ['R2', 'Radius II', 110000, 'Wilayah Kota Cimahi jarak menengah', 2],
      ['R3', 'Radius III', 130000, 'Wilayah Kota Cimahi jarak terjauh', 3],
      ['LUAR', 'Luar Kota (Tabayun)', 200000, 'Delegasi panggilan melalui Pengadilan Agama wilayah tujuan', 4],
      ['GHAIB', 'Ghaib / Tidak Diketahui', 150000, 'Panggilan umum melalui pengumuman resmi / media massa', 5]
    ];
    for (const z of zones) {
      execute(
        'INSERT INTO radius_zones (zone_code, zone_name, tarif_panggilan, description, sort_order) VALUES (?, ?, ?, ?, ?)',
        z,
        false
      );
    }
  }

  const wilayahCount = queryOne('SELECT COUNT(*) as count FROM wilayah_kelurahan');
  if (!wilayahCount || wilayahCount.count === 0) {
    const rMap = {};
    for (const row of queryAll('SELECT id, zone_code FROM radius_zones')) {
      rMap[row.zone_code] = row.id;
    }
    const wilayahList = [
      // Kecamatan Cimahi Selatan (5 Kelurahan)
      ['Cimahi Selatan', 'Utama', rMap.R1, 'Lokasi Kantor Pengadilan Agama Kota Cimahi'],
      ['Cimahi Selatan', 'Leuwigajah', rMap.R1, 'Berbatasan langsung dengan Kelurahan Utama'],
      ['Cimahi Selatan', 'Cibeber', rMap.R2, 'Kecamatan Cimahi Selatan'],
      ['Cimahi Selatan', 'Cibeureum', rMap.R2, 'Kecamatan Cimahi Selatan'],
      ['Cimahi Selatan', 'Melong', rMap.R2, 'Kecamatan Cimahi Selatan'],
      // Kecamatan Cimahi Tengah (6 Kelurahan)
      ['Cimahi Tengah', 'Baros', rMap.R1, 'Dekat akses Jalan Baros'],
      ['Cimahi Tengah', 'Cigugur Tengah', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Cimahi', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Karangmekar', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Padasuka', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Setiamanah', rMap.R2, 'Kecamatan Cimahi Tengah'],
      // Kecamatan Cimahi Utara (4 Kelurahan)
      ['Cimahi Utara', 'Cibabat', rMap.R2, 'Kecamatan Cimahi Utara'],
      ['Cimahi Utara', 'Pasirkaliki', rMap.R2, 'Kecamatan Cimahi Utara'],
      ['Cimahi Utara', 'Citeureup', rMap.R3, 'Kecamatan Cimahi Utara bagian utara'],
      ['Cimahi Utara', 'Cipageran', rMap.R3, 'Kecamatan Cimahi Utara bagian atas'],
      // Kategori Khusus
      ['Luar Wilayah Yurisdiksi', 'Luar Kota Cimahi (Tabayun / Delegasi)', rMap.LUAR, 'Panggilan delegasi via PA setempat'],
      ['Domisili Tidak Diketahui', 'Ghaib (Alamat Tidak Diketahui)', rMap.GHAIB, 'Khusus pihak tergugat/termohon yang tidak diketahui keberadaannya']
    ];
    for (const w of wilayahList) {
      execute(
        'INSERT INTO wilayah_kelurahan (kecamatan, kelurahan, radius_zone_id, notes) VALUES (?, ?, ?, ?)',
        w,
        false
      );
    }
  }

  const caseCount = queryOne('SELECT COUNT(*) as count FROM case_types');
  if (!caseCount || caseCount.count === 0) {
    const cases = [
      ['cerai-gugat', 'Cerai Gugat', 'gugatan', 2, 3, 1, 0, 'FileSignature', 'Gugatan perceraian yang diajukan oleh pihak istri kepada suami.', 1],
      ['cerai-talak', 'Cerai Talak', 'gugatan', 2, 3, 1, 1, 'Scale', 'Permohonan izin ikrar talak yang diajukan oleh pihak suami kepada istri (termasuk panggilan sidang ikrar).', 2],
      ['harta-bersama', 'Gugatan Harta Bersama', 'gugatan', 2, 3, 1, 0, 'Handshake', 'Penyelesaian pembagian harta bersama (gono-gini) pasca perceraian.', 3],
      ['ekonomi-syariah', 'Sengketa Ekonomi Syariah', 'gugatan', 2, 3, 1, 0, 'Landmark', 'Perkara sengketa perbankan, asuransi, atau akad ekonomi syariah.', 4],
      ['itsbat-nikah', 'Itsbat Nikah (Pengesahan Nikah)', 'permohonan', 2, 0, 0, 0, 'Award', 'Permohonan pengesahan perkawinan yang belum tercatat secara resmi.', 5],
      ['dispensasi-kawin', 'Dispensasi Kawin', 'permohonan', 2, 0, 0, 0, 'UserCheck', 'Permohonan izin melangsungkan perkawinan bagi calon mempelai di bawah batas usia.', 6],
      ['ahli-waris', 'Penetapan Ahli Waris', 'permohonan', 2, 0, 0, 0, 'Users', 'Permohonan penetapan status ahli waris secara hukum Islam.', 7],
      ['perwalian', 'Perwalian / Asal Usul Anak', 'permohonan', 2, 0, 0, 0, 'HeartHandshake', 'Permohonan penetapan perwalian anak atau pengesahan asal usul anak.', 8]
    ];
    for (const ct of cases) {
      execute(
        `INSERT INTO case_types
        (slug, name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, icon, description, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ct,
        false
      );
    }
  }

  const annCount = queryOne('SELECT COUNT(*) as count FROM announcements');
  if (!annCount || annCount.count === 0) {
    const items = [
      [
        'Ketentuan Taksiran Panjar & Pengembalian Sisa Panjar Perkara',
        'sk',
        'Panjar biaya perkara bersifat taksiran sementara; apabila terdapat sisa setelah perkara putus dan berkekuatan hukum tetap, wajib dikembalikan kepada pihak berperkara.',
        'Berdasarkan ketentuan administrasi keuangan perkara Mahkamah Agung RI, setiap pihak yang menyetorkan panjar biaya perkara berhak atas transparansi rincian penggunaan biaya. Apabila masih terdapat sisa panjar setelah perkara berkekuatan hukum tetap, sisa panjar dikembalikan melalui layanan PTSP / transfer rekening.',
        'SK-PANJAR/PA-CMI/2026',
        '2026-01-15'
      ],
      [
        'Pendaftaran e-Court Lebih Hemat Biaya Panggilan',
        'panduan',
        'Melalui sistem e-Court, panggilan sidang kepada pihak terdaftar elektronik dikirim melalui domisili elektronik tanpa biaya transport jurusita.',
        'Pengadilan Agama Kota Cimahi Kelas IA mendorong masyarakat memanfaatkan aplikasi e-Court Mahkamah Agung RI untuk pendaftaran perkara, pembayaran panjar secara virtual account, pemanggilan elektronik (e-Summons), hingga e-Litigasi.',
        'PERMA-7-2022',
        '2026-02-01'
      ],
      [
        'Layanan Pembebasan Biaya Perkara (Prodeo) bagi Masyarakat Tidak Mampu',
        'pengumuman',
        'Sesuai PERMA No. 1 Tahun 2014, masyarakat kurang mampu dapat mengajukan pembebasan biaya perkara (Rp 0) dengan melampirkan SKTM / KIP / PKH.',
        'Pemohon yang memenuhi syarat tidak mampu secara ekonomi berhak memperoleh layanan pembebasan biaya perkara (Prodeo) serta bantuan konsultasi penyusunan gugatan melalui Pos Bantuan Hukum (Posbakum) secara gratis di PA Kota Cimahi.',
        'PERMA-1-2014',
        '2026-02-10'
      ]
    ];
    for (const a of items) {
      execute(
        'INSERT INTO announcements (title, category, excerpt, content, doc_number, published_at) VALUES (?, ?, ?, ?, ?, ?)',
        a,
        false
      );
    }
  }

  const setCount = queryOne('SELECT COUNT(*) as count FROM site_settings');
  if (!setCount || setCount.count === 0) {
    const settings = [
      ['court_name', 'Pengadilan Agama Kota Cimahi Kelas IA'],
      ['system_title', 'Kalkulator Panjar Biaya Perkara'],
      ['court_address', 'Jl. Baros, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533'],
      ['court_phone', '(022) 63191919'],
      ['court_email', 'surat@pa-cimahi.go.id'],
      ['service_hours', 'Senin - Kamis: 08.00 - 16.30 WIB | Jumat: 08.00 - 17.00 WIB'],
      ['ticker_text', 'INFORMASI RESMI: Gunakan Kalkulator Panjar untuk menghitung taksiran awal biaya perkara di PA Kota Cimahi • Pendaftaran via e-Court lebih cepat & hemat biaya panggilan • Sisa panjar perkara dikembalikan 100% kepada pihak berperkara.'],
      ['sk_reference', 'Konfigurasi SK Ketua PA Kota Cimahi (Dapat Disesuaikan di Panel Admin)'],
      ['video_url', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
      ['video_title', 'Panduan Pendaftaran Perkara & e-Court PA Kota Cimahi'],
      ['video_subtitle', 'Mengenal tahapan pendaftaran perkara, taksiran panjar biaya (SKUM), dan layanan peradilan elektronik di Pengadilan Agama Kota Cimahi.']
    ];
    for (const s of settings) {
      execute('INSERT INTO site_settings (key, value) VALUES (?, ?)', s, false);
    }
  }
}
