const { pool } = require('../config/db');
const { reviewCreateSchema, reviewStatusSchema } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');

async function getReviews(req, res, next) {
  try {
    const isAdminRequest = Boolean(req.admin && req.query.admin === 'true');
    const { status } = req.query;

    const conditions = [];
    const params = [];

    if (!isAdminRequest) {
      conditions.push("status = 'approved'");
    } else if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM reviews ${whereSql} ORDER BY created_at DESC`,
      params
    );

    const [statsRows] = await pool.query(
      `SELECT COUNT(*) AS approved_count, COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
       FROM reviews
       WHERE status = 'approved'`
    );

    res.json({
      success: true,
      data: rows,
      meta: {
        approvedCount: statsRows[0].approved_count,
        averageRating: Number(statsRows[0].average_rating),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function createReview(req, res, next) {
  try {
    const parsed = reviewCreateSchema.parse(req.body);
    const [result] = await pool.query(
      `INSERT INTO reviews (customer_name, rating, description, travel_route, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [parsed.customer_name, parsed.rating, parsed.description, parsed.travel_route || null]
    );

    res.status(201).json({
      success: true,
      message: 'Thank you for your review! It has been submitted for approval and will appear once reviewed by our team.',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
}

async function updateReviewStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid review ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Review not found.', 404);

    const parsed = reviewStatusSchema.parse(req.body);
    await pool.query(
      'UPDATE reviews SET status = ?, reviewed_at = NOW() WHERE id = ?',
      [parsed.status, id]
    );

    const [updated] = await pool.query('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json({
      success: true,
      message: `Review marked as ${parsed.status}.`,
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteReview(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid review ID.', 400);

    const [result] = await pool.query('DELETE FROM reviews WHERE id = ?', [id]);
    if (!result.affectedRows) throw new AppError('Review not found.', 404);

    res.json({
      success: true,
      message: 'Review deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getReviews,
  createReview,
  updateReviewStatus,
  deleteReview,
};
