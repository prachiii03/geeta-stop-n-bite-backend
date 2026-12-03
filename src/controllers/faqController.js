const { pool } = require('../config/db');
const { faqSchema, toBool } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');

async function getFaqs(req, res, next) {
  try {
    const includeInactive = req.admin && req.query.includeInactive === 'true';
    const whereSql = includeInactive ? '' : 'WHERE is_active = 1';
    const [rows] = await pool.query(
      `SELECT * FROM faqs ${whereSql} ORDER BY display_order ASC, id ASC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
}

async function createFaq(req, res, next) {
  try {
    const parsed = faqSchema.parse(req.body);
    const isActive = toBool(parsed.is_active, true);
    const [result] = await pool.query(
      `INSERT INTO faqs (question, answer, display_order, is_active)
       VALUES (?, ?, ?, ?)`,
      [parsed.question, parsed.answer, parsed.display_order, isActive]
    );

    const [rows] = await pool.query('SELECT * FROM faqs WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'FAQ created successfully.',
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

async function updateFaq(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid FAQ ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM faqs WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('FAQ not found.', 404);
    const existing = existingRows[0];

    const parsed = faqSchema.parse(req.body);
    const isActive = toBool(parsed.is_active, Boolean(existing.is_active));

    await pool.query(
      `UPDATE faqs
       SET question = ?, answer = ?, display_order = ?, is_active = ?
       WHERE id = ?`,
      [parsed.question, parsed.answer, parsed.display_order, isActive, id]
    );

    const [updated] = await pool.query('SELECT * FROM faqs WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'FAQ updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteFaq(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid FAQ ID.', 400);

    const [result] = await pool.query('DELETE FROM faqs WHERE id = ?', [id]);
    if (!result.affectedRows) throw new AppError('FAQ not found.', 404);

    res.json({
      success: true,
      message: 'FAQ deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
};
