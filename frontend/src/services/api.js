import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('panjar_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(num);
}

const SATUAN = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

function terbilangAngka(n) {
  const num = Math.floor(Math.abs(Number(n) || 0));
  if (num === 0) return '';
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangAngka(num - 10)} Belas`;
  if (num < 100) return `${terbilangAngka(Math.floor(num / 10))} Puluh ${terbilangAngka(num % 10)}`.trim();
  if (num < 200) return `Seratus ${terbilangAngka(num - 100)}`.trim();
  if (num < 1000) return `${terbilangAngka(Math.floor(num / 100))} Ratus ${terbilangAngka(num % 100)}`.trim();
  if (num < 2000) return `Seribu ${terbilangAngka(num - 1000)}`.trim();
  if (num < 1000000) return `${terbilangAngka(Math.floor(num / 1000))} Ribu ${terbilangAngka(num % 1000)}`.trim();
  if (num < 1000000000) return `${terbilangAngka(Math.floor(num / 1000000))} Juta ${terbilangAngka(num % 1000000)}`.trim();
  return `${terbilangAngka(Math.floor(num / 1000000000))} Miliar ${terbilangAngka(num % 1000000000)}`.trim();
}

export function terbilangRupiah(amount) {
  const num = Math.floor(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Nol Rupiah';
  return `${terbilangAngka(num)} Rupiah`;
}
