import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD ?? '';
const DB_NAME = process.env.DB_NAME || 'db_panjar_pa_cimahi';

let pool = null;

export async function initDatabase() {
  if (pool) return pool;

  const bootstrapConn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD
  });

  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConn.end();

  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  await createSchema();
  await seedInitialData();
  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool belum diinisialisasi.');
  }
  return pool;
}

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export async function queryAll(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function execute(sql, params = []) {
  const [result] = await getPool().execute(sql, params);
  return result.insertId ?? null;
}

async function createSchema() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      username VARCHAR(60) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(30) NOT NULL DEFAULT 'admin',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS cost_components (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(50) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      amount INT NOT NULL,
      description TEXT,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS radius_zones (
      id INT AUTO_INCREMENT PRIMARY KEY,
      zone_code VARCHAR(30) NOT NULL UNIQUE,
      zone_name VARCHAR(100) NOT NULL,
      tarif_panggilan INT NOT NULL,
      description TEXT,
      sort_order INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS wilayah_kelurahan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      kecamatan VARCHAR(100) NOT NULL,
      kelurahan VARCHAR(120) NOT NULL,
      radius_zone_id INT NOT NULL,
      notes TEXT,
      CONSTRAINT fk_wilayah_radius FOREIGN KEY (radius_zone_id) REFERENCES radius_zones(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS case_types (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(100) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      category ENUM('gugatan', 'permohonan') NOT NULL,
      default_p_calls INT NOT NULL DEFAULT 2,
      default_t_calls INT NOT NULL DEFAULT 3,
      has_pbt TINYINT(1) NOT NULL DEFAULT 1,
      has_ikrar TINYINT(1) NOT NULL DEFAULT 0,
      icon VARCHAR(50) NOT NULL DEFAULT 'Scale',
      description TEXT,
      sort_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS announcements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      category VARCHAR(50) NOT NULL DEFAULT 'pengumuman',
      excerpt TEXT,
      content TEXT NOT NULL,
      doc_number VARCHAR(100),
      published_at DATE NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS calculation_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_type_id INT NOT NULL,
      registration_mode VARCHAR(30) NOT NULL,
      p_wilayah_id INT NULL,
      t_wilayah_id INT NULL,
      extra_t_count INT NOT NULL DEFAULT 0,
      total_amount INT NOT NULL,
      breakdown_json LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_logs_case_type FOREIGN KEY (case_type_id) REFERENCES case_types(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
      CONSTRAINT fk_logs_p_wilayah FOREIGN KEY (p_wilayah_id) REFERENCES wilayah_kelurahan(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
      CONSTRAINT fk_logs_t_wilayah FOREIGN KEY (t_wilayah_id) REFERENCES wilayah_kelurahan(id)
        ON UPDATE CASCADE ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await getPool().query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      \`key\` VARCHAR(100) PRIMARY KEY,
      \`value\` TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function seedInitialData() {
  const userCount = await queryOne('SELECT COUNT(*) as count FROM users');
  if (!userCount || userCount.count === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    await execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Administrator PA Cimahi', 'admin', hash, 'admin']
    );
  }

  const compCount = await queryOne('SELECT COUNT(*) as count FROM cost_components');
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
      await execute(
        'INSERT INTO cost_components (code, name, amount, description) VALUES (?, ?, ?, ?)',
        c
      );
    }
  }

  const radiusCount = await queryOne('SELECT COUNT(*) as count FROM radius_zones');
  if (!radiusCount || radiusCount.count === 0) {
    const zones = [
      ['R1', 'Radius I', 90000, 'Wilayah terdekat dari Kantor PA Kota Cimahi (Jl. Baros, Utama)', 1],
      ['R2', 'Radius II', 110000, 'Wilayah Kota Cimahi jarak menengah', 2],
      ['R3', 'Radius III', 130000, 'Wilayah Kota Cimahi jarak terjauh', 3],
      ['LUAR', 'Luar Kota (Tabayun)', 200000, 'Delegasi panggilan melalui Pengadilan Agama wilayah tujuan', 4],
      ['GHAIB', 'Ghaib / Tidak Diketahui', 150000, 'Panggilan umum melalui pengumuman resmi / media massa', 5]
    ];
    for (const z of zones) {
      await execute(
        'INSERT INTO radius_zones (zone_code, zone_name, tarif_panggilan, description, sort_order) VALUES (?, ?, ?, ?, ?)',
        z
      );
    }
  }

  const wilayahCount = await queryOne('SELECT COUNT(*) as count FROM wilayah_kelurahan');
  if (!wilayahCount || wilayahCount.count === 0) {
    const rMap = {};
    for (const row of await queryAll('SELECT id, zone_code FROM radius_zones')) {
      rMap[row.zone_code] = row.id;
    }
    const wilayahList = [
      ['Cimahi Selatan', 'Utama', rMap.R1, 'Lokasi Kantor Pengadilan Agama Kota Cimahi'],
      ['Cimahi Selatan', 'Leuwigajah', rMap.R1, 'Berbatasan langsung dengan Kelurahan Utama'],
      ['Cimahi Selatan', 'Cibeber', rMap.R2, 'Kecamatan Cimahi Selatan'],
      ['Cimahi Selatan', 'Cibeureum', rMap.R2, 'Kecamatan Cimahi Selatan'],
      ['Cimahi Selatan', 'Melong', rMap.R2, 'Kecamatan Cimahi Selatan'],
      ['Cimahi Tengah', 'Baros', rMap.R1, 'Dekat akses Jalan Baros'],
      ['Cimahi Tengah', 'Cigugur Tengah', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Cimahi', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Karangmekar', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Padasuka', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Tengah', 'Setiamanah', rMap.R2, 'Kecamatan Cimahi Tengah'],
      ['Cimahi Utara', 'Cibabat', rMap.R2, 'Kecamatan Cimahi Utara'],
      ['Cimahi Utara', 'Pasirkaliki', rMap.R2, 'Kecamatan Cimahi Utara'],
      ['Cimahi Utara', 'Citeureup', rMap.R3, 'Kecamatan Cimahi Utara bagian utara'],
      ['Cimahi Utara', 'Cipageran', rMap.R3, 'Kecamatan Cimahi Utara bagian atas'],
      ['Luar Wilayah Yurisdiksi', 'Luar Kota Cimahi (Tabayun / Delegasi)', rMap.LUAR, 'Panggilan delegasi via PA setempat'],
      ['Domisili Tidak Diketahui', 'Ghaib (Alamat Tidak Diketahui)', rMap.GHAIB, 'Khusus pihak tergugat/termohon yang tidak diketahui keberadaannya']
    ];
    for (const w of wilayahList) {
      await execute(
        'INSERT INTO wilayah_kelurahan (kecamatan, kelurahan, radius_zone_id, notes) VALUES (?, ?, ?, ?)',
        w
      );
    }
  }

  const caseCount = await queryOne('SELECT COUNT(*) as count FROM case_types');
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
      await execute(
        `INSERT INTO case_types
        (slug, name, category, default_p_calls, default_t_calls, has_pbt, has_ikrar, icon, description, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ct
      );
    }
  }

  const annCount = await queryOne('SELECT COUNT(*) as count FROM announcements');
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
      await execute(
        'INSERT INTO announcements (title, category, excerpt, content, doc_number, published_at) VALUES (?, ?, ?, ?, ?, ?)',
        a
      );
    }
  }

  const setCount = await queryOne('SELECT COUNT(*) as count FROM site_settings');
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
      await execute('INSERT INTO site_settings (`key`, `value`) VALUES (?, ?)', s);
    }
  }
}
