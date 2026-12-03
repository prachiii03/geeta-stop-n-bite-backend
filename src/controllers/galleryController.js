const path = require('path');
const { pool } = require('../config/db');
const { GALLERY_CATEGORIES, galleryUpdateSchema, toBool } = require('../utils/validators');
const { AppError } = require('../middleware/errorHandler');
const { toPublicUploadUrl, removeUploadedFileIfLocal } = require('../middleware/upload');

async function getGalleryImages(req, res, next) {
  try {
    const isAdminRequest = Boolean(req.admin && req.query.includeInactive === 'true');
    const { category } = req.query;

    const conditions = [];
    const params = [];

    if (!isAdminRequest) {
      conditions.push('is_active = 1');
    }
    if (category && category !== 'All' && GALLERY_CATEGORIES.includes(category)) {
      conditions.push('category = ?');
      params.push(category);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT * FROM gallery_images ${whereSql} ORDER BY display_order ASC, created_at DESC`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
}

async function uploadGalleryImages(req, res, next) {
  try {
    const files = req.files && req.files.length ? req.files : req.file ? [req.file] : [];
    if (!files.length) {
      throw new AppError('Please select at least one image to upload.', 400);
    }

    const category = GALLERY_CATEGORIES.includes(req.body.category) ? req.body.category : 'Food';
    const baseTitle = req.body.title ? String(req.body.title).trim() : '';
    const description = req.body.description ? String(req.body.description).trim() : null;
    const baseOrder = parseInt(req.body.display_order || '0', 10) || 0;

    const inserted = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const fallbackTitle = path.parse(file.originalname).name.replace(/[-_]+/g, ' ').trim() || 'Gallery Photo';
      const title = baseTitle
        ? files.length > 1
          ? `${baseTitle} (${i + 1})`
          : baseTitle
        : fallbackTitle;
      const imageUrl = toPublicUploadUrl('gallery', file.filename);

      const [result] = await pool.query(
        `INSERT INTO gallery_images (title, description, category, image_url, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, TRUE)`,
        [title.slice(0, 150), description, category, imageUrl, baseOrder + i]
      );

      const [rows] = await pool.query('SELECT * FROM gallery_images WHERE id = ?', [result.insertId]);
      inserted.push(rows[0]);
    }

    res.status(201).json({
      success: true,
      message: `${inserted.length} image(s) uploaded successfully.`,
      data: inserted,
    });
  } catch (error) {
    next(error);
  }
}

async function updateGalleryImage(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid gallery image ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM gallery_images WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Gallery image not found.', 404);
    const existing = existingRows[0];

    const parsed = galleryUpdateSchema.parse(req.body);
    const isActive = toBool(parsed.is_active, Boolean(existing.is_active));

    await pool.query(
      `UPDATE gallery_images
       SET title = ?, description = ?, category = ?, display_order = ?, is_active = ?
       WHERE id = ?`,
      [parsed.title, parsed.description || null, parsed.category, parsed.display_order, isActive, id]
    );

    const [updated] = await pool.query('SELECT * FROM gallery_images WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Gallery image updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

async function deleteGalleryImage(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) throw new AppError('Invalid gallery image ID.', 400);

    const [existingRows] = await pool.query('SELECT * FROM gallery_images WHERE id = ?', [id]);
    if (!existingRows.length) throw new AppError('Gallery image not found.', 404);

    await pool.query('DELETE FROM gallery_images WHERE id = ?', [id]);
    removeUploadedFileIfLocal(existingRows[0].image_url);

    res.json({
      success: true,
      message: 'Gallery image deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getGalleryImages,
  uploadGalleryImages,
  updateGalleryImage,
  deleteGalleryImage,
};
