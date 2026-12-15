# Sistem Kalkulator Panjar Biaya Perkara — Pengadilan Agama Kota Cimahi Kelas IA

Aplikasi web **Sistem Kalkulator Panjar Biaya Perkara pada Pengadilan Agama Kota Cimahi Kelas IA** yang dirancang sebagai proyek Kerja Praktik (**Muhammad Ilham — 2311043**) dengan antarmuka (*UI/UX*) dan *design system* yang mengadopsi portal resmi [web.pa-cimahi.go.id](https://web.pa-cimahi.go.id/).

---

## Daftar Isi
1. [Struktur Proyek](#1-struktur-proyek)
2. [Arsitektur dan Alur Data](#2-arsitektur-dan-alur-data)
3. [Persyaratan](#3-persyaratan)
4. [Instalasi](#4-instalasi)
   - [4.1 Environment Backend](#41-environment-backend)
   - [4.2 Database](#42-database)
5. [Membuat Akun Admin Pertama](#5-membuat-akun-admin-pertama)
6. [Menjalankan Aplikasi](#6-menjalankan-aplikasi)
7. [Hak Akses](#7-hak-akses)
8. [API](#8-api)
9. [Rumus Perhitungan Panjar](#9-rumus-perhitungan-panjar)
10. [Database](#10-database)
11. [Backup dan Restore](#11-backup-dan-restore)
12. [Keamanan yang Diterapkan](#12-keamanan-yang-diterapkan)
13. [Pengujian](#13-pengujian)

---

## 1. Struktur Proyek

```text
Laporan kp/
├── .gitignore
├── package.json                                  # Root helper scripts (dev:backend, dev:frontend, build:frontend)
├── README.md
├── backend/
│   ├── .env.example                              # Template konfigurasi environment backend & MySQL
│   ├── package.json
│   ├── database/
│   │   └── db_panjar_pa_cimahi.sql               # Skema DDL & seed awal MySQL (siap import phpMyAdmin)
│   ├── src/
│   │   ├── server.js                             # Entry point Express.js server (port 5000)
│   │   ├── db/
│   │   │   └── database.js                       # Connection pool mysql2/promise, auto-schema & seed awal
│   │   ├── middleware/
│   │   │   └── authJwt.js                        # Middleware verifikasi Bearer token JWT
│   │   ├── routes/
│   │   │   ├── publicRoutes.js                   # Endpoint publik: /health, /bootstrap, /calculate, /search
│   │   │   └── authAndAdminRoutes.js             # Endpoint auth & CRUD admin terproteksi
│   │   ├── scripts/
│   │   │   ├── initDb.js                         # Script inisialisasi schema & seed MySQL
│   │   │   └── createAdmin.js                    # Script CLI pembuatan/reset akun admin pertama
│   │   └── services/
│   │       └── calculatorService.js              # Mesin perhitungan rincian panjar (Reguler & e-Court)
│   └── tests/
│       └── api.test.js                           # Pengujian otomatis endpoint API & kalkulasi panjar
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js                            # Proxy /api -> http://localhost:5000
    ├── public/
    │   ├── favicon.png
    │   └── images/                               # Logo resmi PA Cimahi, foto gedung, ilustrasi footer, motif
    └── src/
        ├── main.jsx
        ├── App.jsx                               # Routing publik & rute admin terpisah
        ├── context/
        │   └── AppDataContext.jsx                # State global hasil /api/bootstrap
        ├── services/
        │   └── api.js                            # Axios client, formatter Rupiah & Terbilang
        ├── styles/
        │   ├── tokens.css                        # CSS variables warna, font, radius, shadow PA Cimahi
        │   └── global.css                        # Navbar glass, Hero, Quick Access, Footer, & Print A4
        ├── components/
        │   ├── layout/
        │   │   ├── Navbar.jsx                    # Floating glass navbar & mobile drawer (publik)
        │   │   └── Footer.jsx                    # Footer 4 kolom informasi resmi PA Kota Cimahi
        │   └── calculator/
        │       ├── PanjarCalculator.jsx          # Kalkulator interaktif 2-kolom & Lembar Cetak A4 SKUM
        │       └── PanjarCalculator.css
        └── pages/
            ├── HomePage.jsx                      # Halaman utama (Hero, Kalkulator, Quick Access, Radius)
            ├── RadiusTarifPage.jsx               # Direktori lengkap 15 kelurahan Kota Cimahi & komponen
            ├── PanduanSKPage.jsx                 # Panduan e-Court, Prodeo, Sisa Panjar & FAQ
            └── admin/
                ├── LoginPage.jsx & LoginPage.css # Halaman login admin (/admin/login)
                └── AdminDashboard.jsx            # Dashboard manajemen tarif, perkara, SK & riwayat
```

---

## 2. Arsitektur dan Alur Data

Aplikasi menggunakan arsitektur **Client–Server (SPA + REST API + MySQL)** yang dipisahkan antara `frontend/` dan `backend/`:

```text
+-----------------------------------+       HTTP/JSON (/api/*)       +-----------------------------------+
|      Frontend (React + Vite)      | -----------------------------> |    Backend (Express.js REST API)  |
|  - HomePage & PanjarCalculator    |     Axios + Vite Proxy         |  - publicRoutes.js                |
|  - RadiusTarifPage & Panduan      | <----------------------------- |  - authAndAdminRoutes.js (JWT)    |
|  - AdminDashboard (/admin/*)      |       Response JSON            |  - calculatorService.js           |
+-----------------------------------+                                +-----------------+-----------------+
                                                                                       |
                                                                           mysql2/promise Pool
                                                                                       v
                                                                     +-----------------------------------+
                                                                     |      MySQL / MariaDB (XAMPP)      |
                                                                     |      db_panjar_pa_cimahi          |
                                                                     |  (8 Tabel Relasional InnoDB)      |
                                                                     +-----------------------------------+
```

### Alur Data Utama
1. **Inisialisasi Halaman (`GET /api/bootstrap`)**: Saat pengguna membuka web, `AppDataContext` mengambil konfigurasi `site_settings`, `cost_components`, `radius_zones`, `wilayah_kelurahan`, `case_types`, `announcements`, dan statistik simulasi dari MySQL.
2. **Perhitungan Panjar (`POST /api/calculate`)**: Pengguna memilih jalur (*Reguler* / *e-Court*), jenis perkara, serta kecamatan/kelurahan domisili para pihak. Backend menjalankan `calculatePanjar()` menggunakan tarif aktif di MySQL, mengembalikan rincian per item + total taksiran, dan menyimpan histori ke tabel `calculation_logs`.
3. **Cetak Simulasi SKUM**: Frontend mengonversi total menjadi teks *Terbilang* Bahasa Indonesia (`terbilangRupiah`) dan merender layout cetak A4 ber-Kop Surat resmi via `@media print`.
4. **Manajemen Tarif Admin**: Admin mengakses `/admin/login` untuk memperoleh token JWT, lalu mengubah tarif radius, pemetaan kelurahan, komponen biaya tetap, jenis perkara, dan teks ticker/pengumuman yang langsung tersimpan ke MySQL.

---

## 3. Persyaratan

Pastikan perangkat lokal sudah terpasang:
- **Node.js** versi `18.x` atau `20+` (teruji pada `v21.7.1`) beserta **npm** (`v10+`).
- **XAMPP** (dengan layanan **Apache** dan **MySQL / MariaDB** port `3306`, serta **phpMyAdmin**).
- **Web Browser modern** (Google Chrome, Microsoft Edge, atau Firefox) dengan dukungan JavaScript & cetak PDF.
- *(Opsional)* **Git** untuk manajemen versi kode sumber.

---

## 4. Instalasi

Clone atau buka direktori proyek di terminal, lalu pasang dependensi root/backend/frontend:

```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 4.1 Environment Backend

Salin file contoh environment `backend/.env.example` menjadi `backend/.env`:

```powershell
Copy-Item backend\.env.example backend\.env
```

Sesuaikan isi `backend/.env` dengan konfigurasi XAMPP lokal Anda:

```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=db_panjar_pa_cimahi
JWT_SECRET=pa-cimahi-panjar-kp-ilham-2026
```

| Variabel | Keterangan | Default XAMPP |
| :--- | :--- | :--- |
| `PORT` | Port server REST API Express | `5000` |
| `DB_HOST` | Host server MySQL | `127.0.0.1` |
| `DB_PORT` | Port layanan MySQL | `3306` |
| `DB_USER` | Username MySQL | `root` |
| `DB_PASSWORD` | Password MySQL (kosong di default XAMPP) | *(kosong)* |
| `DB_NAME` | Nama database aplikasi | `db_panjar_pa_cimahi` |
| `JWT_SECRET` | Kunci rahasia penandatanganan token JWT admin | *(wajib diganti di produksi)* |

### 4.2 Database

1. Buka **XAMPP Control Panel**, lalu klik **Start** pada modul **Apache** dan **MySQL**.
2. Anda dapat menyiapkan database menggunakan **salah satu** dari dua cara berikut:
   - **Cara A — Otomatis via Terminal (Direkomendasikan):**
     ```powershell
     npm --prefix backend run db:init
     ```
     Perintah ini otomatis membuat database `db_panjar_pa_cimahi`, seluruh 8 tabel relasional, serta data awal 3 kecamatan & 15 kelurahan Kota Cimahi.
   - **Cara B — Import Manual via phpMyAdmin:**
     1. Buka `http://localhost/phpmyadmin`.
     2. Klik tab **Import** → pilih file `backend/database/db_panjar_pa_cimahi.sql` → klik **Go / Import**.
3. Pastikan di `phpMyAdmin` database `db_panjar_pa_cimahi` sudah berisi 8 tabel.

---

## 5. Membuat Akun Admin Pertama

Untuk membuat atau mengatur ulang akun administrator pertama secara aman ke tabel `users`, jalankan perintah berikut dari root proyek:

```powershell
npm --prefix backend run create-admin
```

Ikuti prompt interaktif di terminal untuk mengisi **Username**, **Password**, dan **Nama Lengkap** *(password akan otomatis di-hash menggunakan `bcryptjs`)*.

Atau dapat langsung melewati argumen CLI:

```powershell
node backend/src/scripts/createAdmin.js admin admin123 "Administrator PA Cimahi"
```

> **Catatan:** Jika server dijalankan pertama kali dan tabel `users` masih kosong, sistem juga menyiapkan akun bawaan `admin` / `admin123`. Segera ubah password bawaan sebelum aplikasi dipublikasikan.

---

## 6. Menjalankan Aplikasi

Buka **2 terminal** di direktori proyek (pastikan MySQL di XAMPP sudah aktif):

1. **Terminal 1 — Jalankan Backend API (`http://localhost:5000`):**
   ```powershell
   npm run dev:backend
   ```
2. **Terminal 2 — Jalankan Frontend Vite (`http://localhost:5173`):**
   ```powershell
   npm run dev:frontend
   ```

### Daftar URL Akses
- **Halaman Utama & Kalkulator Publik:** `http://localhost:5173/`
- **Daftar Radius & Komponen Biaya:** `http://localhost:5173/radius-tarif`
- **Panduan, e-Court, Prodeo & FAQ:** `http://localhost:5173/panduan`
- **Login Administrator** *(akses langsung tanpa tombol di navbar publik)*: `http://localhost:5173/admin/login`
- **Dashboard Administrator:** `http://localhost:5173/admin/dashboard`

### Build Produksi Frontend
```powershell
npm run build:frontend
```
Hasil build statis tersimpan di `frontend/dist/`.

---

## 7. Hak Akses

| Fitur / Akses | Masyarakat Umum (Publik) | Administrator (Login JWT) |
| :--- | :---: | :---: |
| Akses Beranda, Kalkulator Panjar, Daftar Radius & Panduan | Ya | Ya |
| Cetak / Simpan PDF Lembar Taksiran Panjar (SKUM A4) | Ya | Ya |
| Akses Panel `/admin/login` & `/admin/dashboard` | Tidak | Ya |
| Lihat Statistik & Riwayat Simulasi Perhitungan (`calculation_logs`) | Tidak | Ya |
| Ubah Tarif Zona Radius & Pemetaan Radius Kelurahan | Tidak | Ya |
| Ubah Nominal Komponen Biaya Tetap (PNBP, ATK, Redaksi, Meterai) | Tidak | Ya |
| Tambah / Edit / Nonaktifkan Jenis Perkara & Pengumuman SK | Tidak | Ya |
| Ubah Pengaturan Umum, Teks Ticker & Jam Layanan | Tidak | Ya |

---

## 8. API

Base URL pengembangan: `http://localhost:5000/api`

### Endpoint Publik
| Method | Endpoint | Deskripsi | Parameter / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Cek status API & koneksi MySQL | - |
| `GET` | `/api/bootstrap` | Ambil seluruh data awal UI (settings, radius, wilayah, perkara, pengumuman, statistik) | - |
| `POST` | `/api/calculate` | Hitung estimasi panjar & simpan riwayat ke `calculation_logs` | `{ caseTypeId, registrationMode, pWilayahId, tWilayahId, extraTCount }` |
| `GET` | `/api/search?q=...` | Cari kelurahan/radius, jenis perkara, dan pengumuman | Query `q` |

#### Contoh Request `POST /api/calculate`
```json
{
  "caseTypeId": 1,
  "registrationMode": "reguler",
  "pWilayahId": 1,
  "tWilayahId": 6,
  "extraTCount": 0
}
```

### Endpoint Autentikasi & Admin *(Wajib Header `Authorization: Bearer <token>` kecuali Login/Register)*
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Autentikasi admin dan mengembalikan token JWT (`{ username, password }`) |
| `POST` | `/api/auth/register` | Registrasi akun administrator baru (`{ name, username, password, confirmPassword }`) |
| `GET` | `/api/auth/me` | Verifikasi token dan profil admin aktif |
| `GET` | `/api/admin/users` | Ambil daftar akun administrator terdaftar |
| `POST` | `/api/admin/users` | Buat akun administrator baru dari dashboard |
| `PUT` | `/api/admin/users/:id` | Custom profil akun (ubah nama, username, role, atau password) |
| `DELETE` | `/api/admin/users/:id` | Hapus akun administrator (selain akun yang sedang aktif) |
| `GET` | `/api/admin/overview` | Ambil 100 riwayat kalkulasi terbaru & agregasi rata-rata per jenis perkara |
| `PUT` | `/api/admin/cost-components/:id` | Perbarui nominal & deskripsi komponen biaya tetap |
| `PUT` | `/api/admin/radius-zones/:id` | Perbarui tarif panggilan zona radius |
| `PUT` | `/api/admin/wilayah/:id` | Ubah pemetaan zona radius untuk kelurahan tertentu |
| `POST` | `/api/admin/case-types` | Tambah jenis perkara baru |
| `PUT` | `/api/admin/case-types/:id` | Perbarui jenis perkara |
| `DELETE` | `/api/admin/case-types/:id` | Nonaktifkan jenis perkara (`is_active = 0`) |
| `POST` | `/api/admin/announcements` | Terbitkan pengumuman / referensi SK baru |
| `DELETE` | `/api/admin/announcements/:id` | Nonaktifkan pengumuman (`is_active = 0`) |
| `PUT` | `/api/admin/settings` | Perbarui pengaturan aplikasi, ticker berjalan & jam layanan |

---

## 9. Rumus Perhitungan Panjar

Perhitungan dilakukan di `backend/src/services/calculatorService.js`:

- **Perkara Gugatan (`category = 'gugatan'`):**
  $$\text{Total} = \text{PNBP Pendaftaran} + \text{ATK} + (P_{\text{panggil}} \times \text{Tarif}_P) + (T_{\text{panggil}} \times \text{Jml}_T \times \text{Tarif}_T) + \text{Ikrar (jika Cerai Talak)} + \text{PNBP Panggilan} + \text{PBT} + \text{PNBP PBT} + \text{Redaksi} + \text{Meterai}$$
- **Perkara Permohonan (`category = 'permohonan'`):**
  $$\text{Total} = \text{PNBP Pendaftaran} + \text{ATK} + (P_{\text{panggil}} \times \text{Tarif}_P) + \text{PNBP Panggilan} + \text{Redaksi} + \text{Meterai}$$
- **Mode `e-Court`**: Panggilan untuk Penggugat/Pemohon yang berdomisili elektronik dihitung `Rp 0` (termasuk panggilan Pemohon pada sidang ikrar talak).

---

## 10. Database

Database MySQL bernama **`db_panjar_pa_cimahi`** menggunakan engine `InnoDB` dengan **8 tabel relasional**:

| No | Nama Tabel | Fungsi Utama | Relasi / Kunci |
| :--- | :--- | :--- | :--- |
| 1 | `users` | Menyimpan akun administrator | `id` (PK), `username` (UNIQUE) |
| 2 | `cost_components` | Komponen biaya tetap (PNBP, ATK, Redaksi, Meterai) | `id` (PK), `code` (UNIQUE) |
| 3 | `radius_zones` | Zona radius (Radius I–III, Luar Kota, Ghaib) & tarif panggilan | `id` (PK), `zone_code` (UNIQUE) |
| 4 | `wilayah_kelurahan` | 15 kelurahan di 3 kecamatan Kota Cimahi + wilayah khusus | `id` (PK), `radius_zone_id` → `radius_zones(id)` |
| 5 | `case_types` | Master jenis perkara & bobot frekuensi panggilan default | `id` (PK), `slug` (UNIQUE) |
| 6 | `announcements` | Pengumuman, panduan, dan referensi SK Panjar | `id` (PK) |
| 7 | `calculation_logs` | Log riwayat simulasi perhitungan untuk analitik admin | `id` (PK), FK `case_type_id`, `p_wilayah_id`, `t_wilayah_id` |
| 8 | `site_settings` | Pengaturan identitas pengadilan, ticker & jam kerja | `key` (PK) |

---

## 11. Backup dan Restore

### Melalui phpMyAdmin (GUI XAMPP)
- **Backup (Export):**
  1. Buka `http://localhost/phpmyadmin` → pilih database `db_panjar_pa_cimahi`.
  2. Klik tab **Export** → pilih metode **Quick** (format `SQL`) → klik **Go / Export** untuk mengunduh file `.sql`.
- **Restore (Import):**
  1. Buka `http://localhost/phpmyadmin` → buat atau pilih database `db_panjar_pa_cimahi`.
  2. Klik tab **Import** → pilih file `.sql` hasil backup (atau `backend/database/db_panjar_pa_cimahi.sql`) → klik **Go / Import**.

### Melalui Command Line XAMPP (PowerShell)
- **Backup:**
  ```powershell
  C:\xampp\mysql\bin\mysqldump.exe -u root db_panjar_pa_cimahi > backup_panjar_pa_cimahi.sql
  ```
- **Restore:**
  ```powershell
  cmd /c "C:\xampp\mysql\bin\mysql.exe -u root db_panjar_pa_cimahi < backup_panjar_pa_cimahi.sql"
  ```

---

## 12. Keamanan yang Diterapkan

1. **Hashing Password (`bcryptjs`)**: Password admin tidak pernah disimpan dalam bentuk *plaintext*; seluruh password di-hash dengan salt (`cost factor 10`) sebelum masuk ke tabel `users`.
2. **Autentikasi JWT (`jsonwebtoken`)**: Rute `/api/admin/*` dilindungi middleware `requireAuth` (`backend/src/middleware/authJwt.js`) yang memverifikasi token `Bearer` dengan masa kedaluwarsa `12h`.
3. **Pencegahan SQL Injection (*Parameterized Queries*)**: Seluruh query MySQL di `database.js`, `calculatorService.js`, dan route menggunakan *prepared statement placeholders* (`?`) melalui `mysql2/promise`.
4. **Validasi Input & Batasan Nilai**: Input jenis perkara, wilayah, nominal tarif (`>= 0`, `Number.isNaN` check), dan jumlah tergugat tambahan (`0..10`) divalidasi di sisi backend sebelum diproses.
5. **Isolasi Kredensial (`.env` & `.gitignore`)**: Variabel sensitif (`DB_PASSWORD`, `JWT_SECRET`) disimpan di `backend/.env` dan dikecualikan dari repository Git melalui `.gitignore`.

---

## 13. Pengujian

### 1. Pengujian Backend API & Kalkulasi (Otomatis)
Pastikan layanan **MySQL di XAMPP** aktif, lalu jalankan:
```powershell
npm --prefix backend test
```
Pengujian di `backend/tests/api.test.js` memverifikasi:
- Koneksi pool MySQL dan status `GET /api/health` (`database: "mysql"`).
- Kelengkapan data `GET /api/bootstrap` (`15` kelurahan Kota Cimahi & `>= 8` jenis perkara).
- Akurasi perhitungan `POST /api/calculate` untuk skenario **Cerai Gugat Reguler** (`totalAmount = 695000`) dan **Cerai Talak e-Court** (`totalAmount = 795000`).
- Pencarian wilayah `GET /api/search?q=Baros`.
- Autentikasi `POST /api/auth/login` dan akses rute terproteksi `GET /api/admin/overview`.

### 2. Pengujian Build Produksi Frontend
```powershell
npm run build:frontend
```
Memastikan seluruh modul React, CSS Design System PA Cimahi, dan stylesheet cetak A4 terkompilasi tanpa error ke `frontend/dist/`.

### 3. Pengujian Fungsional Antarmuka (Manual Checklist)
- Memilih jalur **Reguler** vs **e-Court** dan memverifikasi perubahan komponen biaya panggilan Penggugat/Pemohon menjadi `Rp 0` pada mode *e-Court*.
- Memilih kecamatan/kelurahan untuk melihat perubahan otomatis zona Radius I/II/III.
- Menekan **Cetak / PDF Estimasi** dan memastikan tampilan cetak A4 menampilkan Kop Surat PA Kota Cimahi, tabel rincian penuh, dan *Terbilang* dalam 1 halaman.
- Menguji responsivitas halaman di lebar desktop maupun perangkat mobile (`<= 640px`).
- Login melalui `/admin/login` lalu mengubah nominal tarif radius/komponen biaya dan memverifikasi perubahan langsung diterapkan di kalkulator publik.
