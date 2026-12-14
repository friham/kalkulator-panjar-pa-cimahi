CREATE DATABASE IF NOT EXISTS `db_panjar_pa_cimahi`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_panjar_pa_cimahi`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(120) NOT NULL,
  `username` VARCHAR(60) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(30) NOT NULL DEFAULT 'admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cost_components` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `amount` INT NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `radius_zones` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `zone_code` VARCHAR(30) NOT NULL UNIQUE,
  `zone_name` VARCHAR(100) NOT NULL,
  `tarif_panggilan` INT NOT NULL,
  `description` TEXT,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wilayah_kelurahan` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `kecamatan` VARCHAR(100) NOT NULL,
  `kelurahan` VARCHAR(120) NOT NULL,
  `radius_zone_id` INT NOT NULL,
  `notes` TEXT,
  CONSTRAINT `fk_wilayah_radius` FOREIGN KEY (`radius_zone_id`) REFERENCES `radius_zones`(`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_types` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(100) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `category` ENUM('gugatan', 'permohonan') NOT NULL,
  `default_p_calls` INT NOT NULL DEFAULT 2,
  `default_t_calls` INT NOT NULL DEFAULT 3,
  `has_pbt` TINYINT(1) NOT NULL DEFAULT 1,
  `has_ikrar` TINYINT(1) NOT NULL DEFAULT 0,
  `icon` VARCHAR(50) NOT NULL DEFAULT 'Scale',
  `description` TEXT,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `category` VARCHAR(50) NOT NULL DEFAULT 'pengumuman',
  `excerpt` TEXT,
  `content` TEXT NOT NULL,
  `doc_number` VARCHAR(100),
  `published_at` DATE NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `calculation_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `case_type_id` INT NOT NULL,
  `registration_mode` VARCHAR(30) NOT NULL,
  `p_wilayah_id` INT NULL,
  `t_wilayah_id` INT NULL,
  `extra_t_count` INT NOT NULL DEFAULT 0,
  `total_amount` INT NOT NULL,
  `breakdown_json` LONGTEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_logs_case_type` FOREIGN KEY (`case_type_id`) REFERENCES `case_types`(`id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_logs_p_wilayah` FOREIGN KEY (`p_wilayah_id`) REFERENCES `wilayah_kelurahan`(`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_logs_t_wilayah` FOREIGN KEY (`t_wilayah_id`) REFERENCES `wilayah_kelurahan`(`id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `cost_components` (`code`, `name`, `amount`, `description`) VALUES
('PENDAFTARAN', 'Biaya Pendaftaran (PNBP)', 30000, 'Biaya pendaftaran perkara baru sesuai PP No. 5 Tahun 2019'),
('PROSES', 'Biaya Proses / ATK Perkara', 75000, 'Biaya pengelolaan berkas administrasi persidangan (dapat disesuaikan dengan SK PA Cimahi)'),
('PNBP_PANGGILAN', 'PNBP Relaas Panggilan Pertama', 10000, 'Tarif PNBP per panggilan pertama masing-masing pihak'),
('PNBP_PBT', 'PNBP Pemberitahuan Isi Putusan', 10000, 'Tarif PNBP pemberitahuan putusan kepada para pihak'),
('REDAKSI', 'Biaya Redaksi', 10000, 'Biaya hak redaksi atas putusan/penetapan'),
('METERAI', 'Biaya Meterai', 10000, 'Bea meterai pengesahan produk pengadilan');

INSERT IGNORE INTO `radius_zones` (`id`, `zone_code`, `zone_name`, `tarif_panggilan`, `description`, `sort_order`) VALUES
(1, 'R1', 'Radius I', 90000, 'Wilayah terdekat dari Kantor PA Kota Cimahi (Jl. Baros, Utama)', 1),
(2, 'R2', 'Radius II', 110000, 'Wilayah Kota Cimahi jarak menengah', 2),
(3, 'R3', 'Radius III', 130000, 'Wilayah Kota Cimahi jarak terjauh', 3),
(4, 'LUAR', 'Luar Kota (Tabayun)', 200000, 'Delegasi panggilan melalui Pengadilan Agama wilayah tujuan', 4),
(5, 'GHAIB', 'Ghaib / Tidak Diketahui', 150000, 'Panggilan umum melalui pengumuman resmi / media massa', 5);

INSERT IGNORE INTO `wilayah_kelurahan` (`id`, `kecamatan`, `kelurahan`, `radius_zone_id`, `notes`) VALUES
(1, 'Cimahi Selatan', 'Utama', 1, 'Lokasi Kantor Pengadilan Agama Kota Cimahi'),
(2, 'Cimahi Selatan', 'Leuwigajah', 1, 'Berbatasan langsung dengan Kelurahan Utama'),
(3, 'Cimahi Selatan', 'Cibeber', 2, 'Kecamatan Cimahi Selatan'),
(4, 'Cimahi Selatan', 'Cibeureum', 2, 'Kecamatan Cimahi Selatan'),
(5, 'Cimahi Selatan', 'Melong', 2, 'Kecamatan Cimahi Selatan'),
(6, 'Cimahi Tengah', 'Baros', 1, 'Dekat akses Jalan Baros'),
(7, 'Cimahi Tengah', 'Cigugur Tengah', 2, 'Kecamatan Cimahi Tengah'),
(8, 'Cimahi Tengah', 'Cimahi', 2, 'Kecamatan Cimahi Tengah'),
(9, 'Cimahi Tengah', 'Karangmekar', 2, 'Kecamatan Cimahi Tengah'),
(10, 'Cimahi Tengah', 'Padasuka', 2, 'Kecamatan Cimahi Tengah'),
(11, 'Cimahi Tengah', 'Setiamanah', 2, 'Kecamatan Cimahi Tengah'),
(12, 'Cimahi Utara', 'Cibabat', 2, 'Kecamatan Cimahi Utara'),
(13, 'Cimahi Utara', 'Pasirkaliki', 2, 'Kecamatan Cimahi Utara'),
(14, 'Cimahi Utara', 'Citeureup', 3, 'Kecamatan Cimahi Utara bagian utara'),
(15, 'Cimahi Utara', 'Cipageran', 3, 'Kecamatan Cimahi Utara bagian atas'),
(16, 'Luar Wilayah Yurisdiksi', 'Luar Kota Cimahi (Tabayun / Delegasi)', 4, 'Panggilan delegasi via PA setempat'),
(17, 'Domisili Tidak Diketahui', 'Ghaib (Alamat Tidak Diketahui)', 5, 'Khusus pihak tergugat/termohon yang tidak diketahui keberadaannya');

INSERT IGNORE INTO `case_types` (`id`, `slug`, `name`, `category`, `default_p_calls`, `default_t_calls`, `has_pbt`, `has_ikrar`, `icon`, `description`, `sort_order`) VALUES
(1, 'cerai-gugat', 'Cerai Gugat', 'gugatan', 2, 3, 1, 0, 'FileSignature', 'Gugatan perceraian yang diajukan oleh pihak istri kepada suami.', 1),
(2, 'cerai-talak', 'Cerai Talak', 'gugatan', 2, 3, 1, 1, 'Scale', 'Permohonan izin ikrar talak yang diajukan oleh pihak suami kepada istri (termasuk panggilan sidang ikrar).', 2),
(3, 'harta-bersama', 'Gugatan Harta Bersama', 'gugatan', 2, 3, 1, 0, 'Handshake', 'Penyelesaian pembagian harta bersama (gono-gini) pasca perceraian.', 3),
(4, 'ekonomi-syariah', 'Sengketa Ekonomi Syariah', 'gugatan', 2, 3, 1, 0, 'Landmark', 'Perkara sengketa perbankan, asuransi, atau akad ekonomi syariah.', 4),
(5, 'itsbat-nikah', 'Itsbat Nikah (Pengesahan Nikah)', 'permohonan', 2, 0, 0, 0, 'Award', 'Permohonan pengesahan perkawinan yang belum tercatat secara resmi.', 5),
(6, 'dispensasi-kawin', 'Dispensasi Kawin', 'permohonan', 2, 0, 0, 0, 'UserCheck', 'Permohonan izin melangsungkan perkawinan bagi calon mempelai di bawah batas usia.', 6),
(7, 'ahli-waris', 'Penetapan Ahli Waris', 'permohonan', 2, 0, 0, 0, 'Users', 'Permohonan penetapan status ahli waris secara hukum Islam.', 7),
(8, 'perwalian', 'Perwalian / Asal Usul Anak', 'permohonan', 2, 0, 0, 0, 'HeartHandshake', 'Permohonan penetapan perwalian anak atau pengesahan asal usul anak.', 8);

INSERT IGNORE INTO `announcements` (`id`, `title`, `category`, `excerpt`, `content`, `doc_number`, `published_at`) VALUES
(1, 'Ketentuan Taksiran Panjar & Pengembalian Sisa Panjar Perkara', 'sk', 'Panjar biaya perkara bersifat taksiran sementara; apabila terdapat sisa setelah perkara putus dan berkekuatan hukum tetap, wajib dikembalikan kepada pihak berperkara.', 'Berdasarkan ketentuan administrasi keuangan perkara Mahkamah Agung RI, setiap pihak yang menyetorkan panjar biaya perkara berhak atas transparansi rincian penggunaan biaya. Apabila masih terdapat sisa panjar setelah perkara berkekuatan hukum tetap, sisa panjar dikembalikan melalui layanan PTSP / transfer rekening.', 'SK-PANJAR/PA-CMI/2026', '2026-01-15'),
(2, 'Pendaftaran e-Court Lebih Hemat Biaya Panggilan', 'panduan', 'Melalui sistem e-Court, panggilan sidang kepada pihak terdaftar elektronik dikirim melalui domisili elektronik tanpa biaya transport jurusita.', 'Pengadilan Agama Kota Cimahi Kelas IA mendorong masyarakat memanfaatkan aplikasi e-Court Mahkamah Agung RI untuk pendaftaran perkara, pembayaran panjar secara virtual account, pemanggilan elektronik (e-Summons), hingga e-Litigasi.', 'PERMA-7-2022', '2026-02-01'),
(3, 'Layanan Pembebasan Biaya Perkara (Prodeo) bagi Masyarakat Tidak Mampu', 'pengumuman', 'Sesuai PERMA No. 1 Tahun 2014, masyarakat kurang mampu dapat mengajukan pembebasan biaya perkara (Rp 0) dengan melampirkan SKTM / KIP / PKH.', 'Pemohon yang memenuhi syarat tidak mampu secara ekonomi berhak memperoleh layanan pembebasan biaya perkara (Prodeo) serta bantuan konsultasi penyusunan gugatan melalui Pos Bantuan Hukum (Posbakum) secara gratis di PA Kota Cimahi.', 'PERMA-1-2014', '2026-02-10');

INSERT IGNORE INTO `site_settings` (`key`, `value`) VALUES
('court_name', 'Pengadilan Agama Kota Cimahi Kelas IA'),
('system_title', 'Kalkulator Panjar Biaya Perkara'),
('court_address', 'Jl. Baros, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533'),
('court_phone', '(022) 63191919'),
('court_email', 'surat@pa-cimahi.go.id'),
('service_hours', 'Senin - Kamis: 08.00 - 16.30 WIB | Jumat: 08.00 - 17.00 WIB'),
('ticker_text', 'INFORMASI RESMI: Gunakan Kalkulator Panjar untuk menghitung taksiran awal biaya perkara di PA Kota Cimahi • Pendaftaran via e-Court lebih cepat & hemat biaya panggilan • Sisa panjar perkara dikembalikan 100% kepada pihak berperkara.'),
('sk_reference', 'Konfigurasi SK Ketua PA Kota Cimahi (Dapat Disesuaikan di Panel Admin)'),
('video_url', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
('video_title', 'Panduan Pendaftaran Perkara & e-Court PA Kota Cimahi'),
('video_subtitle', 'Mengenal tahapan pendaftaran perkara, taksiran panjar biaya (SKUM), dan layanan peradilan elektronik di Pengadilan Agama Kota Cimahi.');
