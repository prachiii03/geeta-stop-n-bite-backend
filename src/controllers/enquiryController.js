const { pool } = require('../config/db');
const { enquiryCreateSchema, toBool } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');

async function createEnquiry(req, res, next) {
  try {
    const parsed = enquiryCreateSchema.parse(req.body);
    const [result] = await pool.query(
      `INSERT INTO enquiries (name, mobile, email, message)
       VALUES (?, ?, ?, ?)`,
      [parsed.name, parsed.mobile, parsed.email || null, parsed.message]
    );

    res.status(201).json({
      success: true,
      message: 'Thank you! Your enquiry has been received by Hotel Geeta Restaurant.',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
}

async function getEnquiries(req, res, next) {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const params = [];

    if (status === 'unread') {
      conditions.push('is_read = 0');
    } else if (status === 'read') {
      conditions.push('is_read = 1');
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(name LIKE ? OR mobile LIKE ? OR email LIKE ? OR message LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM enquiries ${whereSql} ORDER BY created_at DESC`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
}

async function updateEnquiryStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid enquiry ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM enquiries WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Enquiry not found.', 404);

    const isRead = toBool(req.body.is_read, true);
    await pool.query(
      'UPDATE enquiries SET is_read = ?, read_at = ? WHERE id = ?',
      [isRead, isRead ? new Date() : null, id]
    );

    const [updated] = await pool.query('SELECT * FROM enquiries WHERE id = ?', [id]);
    res.json({
      success: true,
      message: isRead ? 'Marked as read.' : 'Marked as unread.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteEnquiry(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid enquiry ID.', 400);

    const [result] = await pool.query('DELETE FROM enquiries WHERE id = ?', [id]);
    if (!result.affectedRows) throw new AppError('Enquiry not found.', 404);

    res.json({
      success: true,
      message: 'Enquiry deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
  deleteEnquiry,
};
