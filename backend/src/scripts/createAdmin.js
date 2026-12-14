import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { initDatabase, queryOne, execute, closeDatabase } from '../db/database.js';

async function main() {
  await initDatabase();

  let username = process.argv[2];
  let password = process.argv[3];
  let name = process.argv[4];

  if (!username || !password) {
    const rl = readline.createInterface({ input, output });
    try {
      username = (await rl.question('Username admin: ')).trim();
      password = (await rl.question('Password admin: ')).trim();
      name = (await rl.question('Nama lengkap admin [Administrator PA Cimahi]: ')).trim();
    } finally {
      rl.close();
    }
  }

  if (!username || !password) {
    console.error('Username dan password wajib diisi.');
    process.exit(1);
  }

  const finalName = name || 'Administrator PA Cimahi';
  const passwordHash = bcrypt.hashSync(password, 10);
  const existing = await queryOne('SELECT id FROM users WHERE username = ?', [username]);

  if (existing) {
    await execute(
      'UPDATE users SET name = ?, password_hash = ?, role = ? WHERE id = ?',
      [finalName, passwordHash, 'admin', existing.id]
    );
    console.log(`Akun admin "${username}" berhasil diperbarui.`);
  } else {
    await execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      [finalName, username, passwordHash, 'admin']
    );
    console.log(`Akun admin "${username}" berhasil dibuat.`);
  }

  await closeDatabase();
}

main().catch((err) => {
  console.error('Gagal membuat akun admin:', err.message);
  process.exit(1);
});
