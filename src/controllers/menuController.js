const { pool } = require('../config/db');
const { menuItemSchema, slugify, toBool, toNullablePrice } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');
const { toPublicUploadUrl, removeUploadedFileIfLocal } = require('../middleware/upload');

async function getMenuItems(req, res, next) {
  try {
    const isAdminRequest = Boolean(req.admin && req.query.admin === 'true');
    const {
      category,
      search,
      featured,
      available,
      page = '1',
      limit = '100',
    } = req.query;

    const conditions = [];
    const params = [];

    if (!isAdminRequest) {
      conditions.push('c.is_active = 1');
    }

    if (category && category !== 'all') {
      if (/^\d+$/.test(String(category))) {
        conditions.push('m.category_id = ?');
        params.push(parseInt(category, 10));
      } else {
        conditions.push('c.slug = ?');
        params.push(String(category));
      }
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(m.name LIKE ? OR m.description LIKE ? OR c.name LIKE ?)');
      params.push(term, term, term);
    }

    if (featured === 'true' || featured === '1') {
      conditions.push('m.is_featured = 1');
    }

    if (available === 'true' || available === '1') {
      conditions.push('m.is_available = 1');
    } else if (available === 'false' || available === '0') {
      conditions.push('m.is_available = 0');
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));
    const offset = (pageNum - 1) * limitNum;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT m.*, c.name AS category_name, c.slug AS category_slug
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       ${whereSql}
       ORDER BY c.display_order ASC, m.display_order ASC, m.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0].total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(countRows[0].total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getMenuItemById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid menu item ID.', 400);

    const [rows] = await pool.query(
      `SELECT m.*, c.name AS category_name, c.slug AS category_slug
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       WHERE m.id = ? LIMIT 1`,
      [id]
    );

    if (!rows.length) throw new AppError('Menu item not found.', 404);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function createMenuItem(req, res, next) {
  try {
    const parsed = menuItemSchema.parse(req.body);
    const price = toNullablePrice(parsed.price);
    if (Number.isNaN(price)) {
      throw new AppError('Price must be a valid non-negative number.', 400);
    }

    const [catRows] = await pool.query('SELECT id FROM categories WHERE id = ?', [parsed.category_id]);
    if (!catRows.length) throw new AppError('Selected category does not exist.', 400);

    let slug = slugify(parsed.name);
    const [existingSlug] = await pool.query('SELECT id FROM menu_items WHERE slug = ?', [slug]);
    if (existingSlug.length) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const imageUrl = req.file
      ? toPublicUploadUrl('menu', req.file.filename)
      : parsed.image_url || null;

    const isVeg = toBool(parsed.is_vegetarian, true);
    const isAvail = toBool(parsed.is_available, true);
    const isFeat = toBool(parsed.is_featured, false);

    const [result] = await pool.query(
      `INSERT INTO menu_items
        (category_id, name, slug, description, price, image_url, is_vegetarian, is_available, is_featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parsed.category_id,
        parsed.name,
        slug,
        parsed.description || null,
        price,
        imageUrl,
        isVeg,
        isAvail,
        isFeat,
        parsed.display_order,
      ]
    );

    const [created] = await pool.query(
      `SELECT m.*, c.name AS category_name, c.slug AS category_slug
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Menu item added successfully.',
      data: created[0],
    });
  } catch (error) {
    next(error);
  }
}

async function updateMenuItem(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid menu item ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM menu_items WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Menu item not found.', 404);
    const existing = existingRows[0];

    const parsed = menuItemSchema.parse(req.body);
    const price = toNullablePrice(parsed.price);
    if (Number.isNaN(price)) {
      throw new AppError('Price must be a valid non-negative number.', 400);
    }

    const [catRows] = await pool.query('SELECT id FROM categories WHERE id = ?', [parsed.category_id]);
    if (!catRows.length) throw new AppError('Selected category does not exist.', 400);

    let slug = slugify(parsed.name);
    const [existingSlug] = await pool.query(
      'SELECT id FROM menu_items WHERE slug = ? AND id != ?',
      [slug, id]
    );
    if (existingSlug.length) {
      slug = `${slug}-${id}`;
    }

    let imageUrl = existing.image_url;
    if (req.file) {
      imageUrl = toPublicUploadUrl('menu', req.file.filename);
      removeUploadedFileIfLocal(existing.image_url);
    } else if (parsed.image_url !== undefined) {
      imageUrl = parsed.image_url || existing.image_url;
    }

    const isVeg = toBool(parsed.is_vegetarian, Boolean(existing.is_vegetarian));
    const isAvail = toBool(parsed.is_available, Boolean(existing.is_available));
    const isFeat = toBool(parsed.is_featured, Boolean(existing.is_featured));

    await pool.query(
      `UPDATE menu_items
       SET category_id = ?, name = ?, slug = ?, description = ?, price = ?, image_url = ?,
           is_vegetarian = ?, is_available = ?, is_featured = ?, display_order = ?
       WHERE id = ?`,
      [
        parsed.category_id,
        parsed.name,
        slug,
        parsed.description || null,
        price,
        imageUrl,
        isVeg,
        isAvail,
        isFeat,
        parsed.display_order,
        id,
      ]
    );

    const [updated] = await pool.query(
      `SELECT m.*, c.name AS category_name, c.slug AS category_slug
       FROM menu_items m
       INNER JOIN categories c ON c.id = m.category_id
       WHERE m.id = ?`,
      [id]
    );

    res.json({
      success: true,
      message: 'Menu item updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteMenuItem(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid menu item ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM menu_items WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Menu item not found.', 404);

    await pool.query('DELETE FROM menu_items WHERE id = ?', [id]);
    removeUploadedFileIfLocal(existingRows[0].image_url);

    res.json({
      success: true,
      message: 'Menu item deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
};
