const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/db');

async function startServer() {
  try {
    await testConnection();
    console.log('[DB] MySQL connection established successfully.');
  } catch (error) {
    console.error('[DB] Unable to connect to MySQL:', error.message);
    console.error('[DB] Please verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in backend/.env');
  }

  app.listen(env.port, () => {
    console.log(`[API] Hotel Geeta Restaurant backend listening on http://localhost:${env.port}`);
  });
}

startServer();
