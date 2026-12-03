const { pool } = require('../config/db');
const { categorySchema, slugify, toBool } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');
const { toPublicUploadUrl, removeUploadedFileIfLocal } = require('../middleware/upload');

async function getCategories(req, res, next) {
  try {
    const includeInactive = req.admin && req.query.includeInactive === 'true';
    const whereClause = includeInactive ? '' : 'WHERE c.is_active = 1';

    const [rows] = await pool.query(
      `SELECT c.*, COUNT(m.id) AS item_count
       FROM categories c
       LEFT JOIN menu_items m ON m.category_id = c.id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.name ASC`
    );

    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const parsed = categorySchema.parse(req.body);
    const slug = slugify(parsed.name);
    const imageUrl = req.file
      ? toPublicUploadUrl('categories', req.file.filename)
      : parsed.image_url || null;
    const isActive = toBool(parsed.is_active, true);

    const [result] = await pool.query(
      `INSERT INTO categories (name, slug, description, image_url, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [parsed.name, slug, parsed.description || null, imageUrl, parsed.display_order, isActive]
    );

    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid category ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Category not found.', 404);
    const existing = existingRows[0];

    const parsed = categorySchema.parse(req.body);
    const slug = slugify(parsed.name);
    const isActive = toBool(parsed.is_active, Boolean(existing.is_active));

    let imageUrl = existing.image_url;
    if (req.file) {
      imageUrl = toPublicUploadUrl('categories', req.file.filename);
      removeUploadedFileIfLocal(existing.image_url);
    } else if (parsed.image_url !== undefined) {
      imageUrl = parsed.image_url || existing.image_url;
    }

    await pool.query(
      `UPDATE categories
       SET name = ?, slug = ?, description = ?, image_url = ?, display_order = ?, is_active = ?
       WHERE id = ?`,
      [parsed.name, slug, parsed.description || null, imageUrl, parsed.display_order, isActive, id]
    );

    const [updated] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Category updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteCategory(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid category ID.', 400);

    const [existingRows] = await connection.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Category not found.', 404);
    const existing = existingRows[0];

    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS count FROM menu_items WHERE category_id = ?',
      [id]
    );
    const itemCount = countRows[0].count;
    const reassignTo = req.query.reassignTo ? parseInt(req.query.reassignTo, 10) : null;

    if (itemCount > 0) {
      if (!reassignTo) {
        throw new AppError(
          `Cannot delete category because it contains ${itemCount} menu item(s). Reassign those items to another category first.`,
          409
        );
      }
      if (reassignTo === id) {
        throw new AppError('Cannot reassign items to the same category being deleted.', 400);
      }
      const [targetCat] = await connection.query('SELECT id FROM categories WHERE id = ?', [reassignTo]);
      if (!targetCat.length) {
        throw new AppError('Target category for reassignment does not exist.', 404);
      }

      await connection.beginTransaction();
      await connection.query('UPDATE menu_items SET category_id = ? WHERE category_id = ?', [reassignTo, id]);
      await connection.query('DELETE FROM categories WHERE id = ?', [id]);
      await connection.commit();
    } else {
      await connection.query('DELETE FROM categories WHERE id = ?', [id]);
    }

    removeUploadedFileIfLocal(existing.image_url);
    res.json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    next(error);
  } finally {
    connection.release();
  }
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
