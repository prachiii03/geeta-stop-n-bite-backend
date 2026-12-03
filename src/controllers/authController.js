const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const env = require('../config/env');
const { loginSchema } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');

async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, role, is_active FROM admins WHERE email = ? LIMIT 1',
      [parsed.email.toLowerCase()]
    );

    if (!rows.length) {
      throw new AppError('Invalid email or password.', 401);
    }

    const admin = rows[0];
    if (!admin.is_active) {
      throw new AppError('This admin account has been deactivated.', 403);
    }

    const isMatch = await bcrypt.compare(parsed.password, admin.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    await pool.query('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [admin.id]);

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    res.cookie('hg_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function logout(_req, res) {
  res.clearCookie('hg_token');
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

async function me(req, res) {
  res.json({
    success: true,
    admin: req.admin,
  });
}

module.exports = {
  login,
  logout,
  me,
};
