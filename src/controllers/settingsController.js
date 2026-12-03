const { pool } = require('../config/db');
const { settingsSchema } = require('../utils/validators');
const { toPublicUploadUrl, removeUploadedFileIfLocal } = require('../middleware/upload');

async function getSettings(_req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM restaurant_settings WHERE id = 1 LIMIT 1');
    res.json({
      success: true,
      data: rows[0] || null,
    });
  } catch (error) {
    next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const [existingRows] = await pool.query('SELECT * FROM restaurant_settings WHERE id = 1 LIMIT 1');
    const existing = existingRows[0] || {};

    const parsed = settingsSchema.parse(req.body);

    let logoUrl = existing.logo_url || null;
    if (req.file) {
      logoUrl = toPublicUploadUrl('settings', req.file.filename);
      removeUploadedFileIfLocal(existing.logo_url);
    } else if (req.body.remove_logo === 'true' || req.body.remove_logo === true) {
      removeUploadedFileIfLocal(existing.logo_url);
      logoUrl = null;
    }

    await pool.query(
      `INSERT INTO restaurant_settings (
        id, restaurant_name, tagline_mr, tagline_en, logo_url, address,
        phone, whatsapp_number, whatsapp_prefill_message, email, opening_hours,
        google_maps_url, google_maps_embed_url,
        facebook_url, instagram_url, youtube_url,
        seo_title, seo_description, seo_keywords, updated_by
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        restaurant_name = VALUES(restaurant_name),
        tagline_mr = VALUES(tagline_mr),
        tagline_en = VALUES(tagline_en),
        logo_url = VALUES(logo_url),
        address = VALUES(address),
        phone = VALUES(phone),
        whatsapp_number = VALUES(whatsapp_number),
        whatsapp_prefill_message = VALUES(whatsapp_prefill_message),
        email = VALUES(email),
        opening_hours = VALUES(opening_hours),
        google_maps_url = VALUES(google_maps_url),
        google_maps_embed_url = VALUES(google_maps_embed_url),
        facebook_url = VALUES(facebook_url),
        instagram_url = VALUES(instagram_url),
        youtube_url = VALUES(youtube_url),
        seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description),
        seo_keywords = VALUES(seo_keywords),
        updated_by = VALUES(updated_by)`,
      [
        parsed.restaurant_name,
        parsed.tagline_mr || '',
        parsed.tagline_en || '',
        logoUrl,
        parsed.address,
        parsed.phone || null,
        parsed.whatsapp_number || null,
        parsed.whatsapp_prefill_message || '',
        parsed.email || null,
        parsed.opening_hours || '',
        parsed.google_maps_url,
        parsed.google_maps_embed_url || null,
        parsed.facebook_url || null,
        parsed.instagram_url || null,
        parsed.youtube_url || null,
        parsed.seo_title,
        parsed.seo_description,
        parsed.seo_keywords || '',
        req.admin.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM restaurant_settings WHERE id = 1 LIMIT 1');
    res.json({
      success: true,
      message: 'Restaurant settings saved successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSettings,
  updateSettings,
};
