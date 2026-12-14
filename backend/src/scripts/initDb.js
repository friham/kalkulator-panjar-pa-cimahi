import { initDatabase, closeDatabase } from '../db/database.js';

async function main() {
  await initDatabase();
  console.log('Database MySQL db_panjar_pa_cimahi berhasil diinisialisasi dan diisi data awal.');
  await closeDatabase();
}

main().catch((err) => {
  console.error('Gagal menginisialisasi database MySQL:', err.message);
  process.exit(1);
});
