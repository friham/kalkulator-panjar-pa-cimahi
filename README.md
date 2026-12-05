# Sistem Kalkulator Panjar Biaya Perkara — PA Kota Cimahi Kelas IA

Proyek Kerja Praktik (**Muhammad Ilham — 2311043**): *Perancangan Sistem Kalkulator Panjar Biaya Perkara pada Pengadilan Agama Kota Cimahi Berbasis Web* dengan tampilan antarmuka (UI/UX) mengikuti website resmi [web.pa-cimahi.go.id](https://web.pa-cimahi.go.id/).

## Struktur Proyek

- `frontend/` — Aplikasi **React + Vite** (Design System hijau-emas PA Cimahi, Floating Navbar, Hero + Ticker + Dual Search, Kalkulator Panjar interaktif + Cetak Preview SKUM, Direktori Radius 15 Kelurahan Kota Cimahi, Panduan & FAQ, SAPA Virtual Assistant, Widget Aksesibilitas, serta Admin Dashboard).
- `backend/` — **REST API Express.js + SQLite (`sql.js`)** dengan autentikasi JWT untuk pengelolaan tarif radius, komponen biaya, jenis perkara, pengumuman SK, dan riwayat simulasi.

## Cara Menjalankan di Lokal

Buka 2 terminal pada folder `d:\Laporan kp`:

1. **Jalankan Backend API (`http://localhost:5000`):**
   ```powershell
   npm run dev:backend
   ```
2. **Jalankan Frontend (`http://localhost:5173`):**
   ```powershell
   npm run dev:frontend
   ```

## Akun Admin Default

- URL Login: `http://localhost:5173/admin/login`
- Username: `admin`
- Password: `admin123`

> **Catatan Tarif:** Nominal awal pada database (`cost_components` dan `radius_zones`) adalah data konfigurasi awal untuk simulasi. Silakan sesuaikan nominalnya melalui **Admin Dashboard** agar sesuai 100% dengan SK Panjar Biaya Perkara Ketua PA Kota Cimahi yang berlaku.
