const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

async function runSqlFile(connection, filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  await connection.query(sql);
}

async function initDatabase() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    const localSchema = path.resolve(__dirname, '../database/schema.sql');
    const rootSchema = path.resolve(__dirname, '../../database/schema.sql');
    const localSeed = path.resolve(__dirname, '../database/seed.sql');
    const rootSeed = path.resolve(__dirname, '../../database/seed.sql');

    const schemaPath = fs.existsSync(localSchema) ? localSchema : rootSchema;
    const seedPath = fs.existsSync(localSeed) ? localSeed : rootSeed;

    console.log('[DB INIT] Running schema.sql...');
    await runSqlFile(connection, schemaPath);

    console.log('[DB INIT] Running seed.sql...');
    await runSqlFile(connection, seedPath);

    console.log('[DB INIT] Database initialized and seeded successfully.');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('[DB INIT] Failed:', err.message);
  process.exit(1);
});
