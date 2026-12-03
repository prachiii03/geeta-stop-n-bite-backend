const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hotel_geeta_db',
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

if (!env.jwtSecret && env.nodeEnv === 'production') {
  throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
}

if (!env.jwtSecret) {
  // Development fallback generated per process or warning (never a hardcoded static production secret)
  const crypto = require('crypto');
  env.jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[WARN] JWT_SECRET not set in .env — using ephemeral dev secret (tokens reset on restart).');
}

module.exports = env;
