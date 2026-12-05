import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './db/database.js';
import publicRoutes from './routes/publicRoutes.js';
import authAndAdminRoutes from './routes/authAndAdminRoutes.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', publicRoutes);
app.use('/api', authAndAdminRoutes);

async function start() {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`Server API Kalkulator Panjar PA Cimahi berjalan di http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
