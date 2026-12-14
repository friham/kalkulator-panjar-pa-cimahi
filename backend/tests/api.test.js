import assert from 'node:assert/strict';
import express from 'express';
import cors from 'cors';
import { initDatabase, closeDatabase, queryOne } from '../src/db/database.js';
import publicRoutes from '../src/routes/publicRoutes.js';
import authAndAdminRoutes from '../src/routes/authAndAdminRoutes.js';

async function runTests() {
  await initDatabase();

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api', publicRoutes);
  app.use('/api', authAndAdminRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const healthRes = await fetch(`${baseUrl}/health`);
    const health = await healthRes.json();
    assert.equal(healthRes.status, 200);
    assert.equal(health.status, 'ok');
    assert.equal(health.database, 'mysql');

    const bootRes = await fetch(`${baseUrl}/bootstrap`);
    const boot = await bootRes.json();
    assert.equal(bootRes.status, 200);
    assert.equal(boot.data.stats.totalKelurahanCimahi, 15);
    assert.ok(boot.data.caseTypes.length >= 8);

    const calcRegRes = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caseTypeId: 1,
        registrationMode: 'reguler',
        pWilayahId: 1,
        tWilayahId: 6,
        extraTCount: 0
      })
    });
    const calcReg = await calcRegRes.json();
    assert.equal(calcRegRes.status, 200);
    assert.equal(calcReg.data.totalAmount, 695000);

    const calcEcourtRes = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caseTypeId: 2,
        registrationMode: 'ecourt',
        pWilayahId: 1,
        tWilayahId: 14,
        extraTCount: 0
      })
    });
    const calcEcourt = await calcEcourtRes.json();
    assert.equal(calcEcourtRes.status, 200);
    assert.equal(calcEcourt.data.totalAmount, 795000);

    const searchRes = await fetch(`${baseUrl}/search?q=Baros`);
    const search = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.equal(search.data.wilayah.length, 1);

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const login = await loginRes.json();
    assert.equal(loginRes.status, 200);
    assert.ok(login.token);

    const ovRes = await fetch(`${baseUrl}/admin/overview`, {
      headers: { Authorization: `Bearer ${login.token}` }
    });
    const ov = await ovRes.json();
    assert.equal(ovRes.status, 200);
    assert.ok(Array.isArray(ov.data.logs));

    const row = await queryOne('SELECT COUNT(*) AS cnt FROM wilayah_kelurahan');
    assert.equal(Number(row.cnt), 17);

    console.log('ALL_MYSQL_API_TESTS_PASSED');
  } finally {
    server.close();
    await closeDatabase();
  }
}

runTests().catch((err) => {
  console.error('TEST_FAILED:', err);
  process.exit(1);
});
