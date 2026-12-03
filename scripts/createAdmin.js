const readline = require('readline');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

function ask(rl, question, hidden = false) {
  return new Promise((resolve) => {
    if (!hidden) {
      rl.question(question, (answer) => resolve(answer.trim()));
      return;
    }

    const stdin = process.stdin;
    const onData = (char) => {
      const str = char.toString();
      if (str === '\n' || str === '\r' || str === '\u0004') {
        stdin.removeListener('data', onData);
      }
    };
    stdin.on('data', onData);
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function createAdmin() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    let name = process.env.ADMIN_NAME || process.argv[2] || '';
    let email = process.env.ADMIN_EMAIL || process.argv[3] || '';
    let password = process.env.ADMIN_PASSWORD || process.argv[4] || '';

    if (!name) name = await ask(rl, 'Admin Full Name: ');
    if (!email) email = await ask(rl, 'Admin Email: ');
    if (!password) password = await ask(rl, 'Admin Password (min 8 chars): ', true);

    if (!name || !email || !email.includes('@')) {
      throw new Error('A valid name and email address are required.');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const hash = await bcrypt.hash(password, 12);
    const normalizedEmail = email.toLowerCase();

    await pool.query(
      `INSERT INTO admins (name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, 'super_admin', TRUE)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         password_hash = VALUES(password_hash),
         is_active = TRUE`,
      [name, normalizedEmail, hash]
    );

    console.log(`[ADMIN] Admin account ready for ${normalizedEmail}`);
  } finally {
    rl.close();
    await pool.end();
  }
}

createAdmin().catch((err) => {
  console.error('[ADMIN] Error creating admin:', err.message);
  process.exit(1);
});
