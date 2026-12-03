const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pool } = require('../config/db');

/**
 * Verifies JWT from Authorization header ("Bearer <token>") or HttpOnly cookie ("hg_token").
 * Attaches req.admin = { id, name, email, role } on success.
 */
async function authenticateAdmin(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.hg_token) {
      token = req.cookies.hg_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please log in again.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, role, is_active FROM admins WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'Admin account not found or deactivated.',
      });
    }

    req.admin = rows[0];
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional auth middleware for public GET routes that return extra items (e.g. inactive/pending)
 * when called by an authenticated admin.
 */
async function optionalAdmin(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies.hg_token) {
      token = req.cookies.hg_token;
    }

    if (!token) return next();

    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      const [rows] = await pool.query(
        'SELECT id, name, email, role, is_active FROM admins WHERE id = ? LIMIT 1',
        [decoded.id]
      );
      if (rows.length && rows[0].is_active) {
        req.admin = rows[0];
      }
    } catch (_) {
      // Ignore invalid optional token for public view
    }
    next();
  } catch (error) {
    next(error);
  }
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
}

module.exports = {
  authenticateAdmin,
  optionalAdmin,
  authorizeRoles,
};
