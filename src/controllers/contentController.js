const { pool } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { toPublicUploadUrl, removeUploadedFileIfLocal } = require('../middleware/upload');

const VALID_SECTIONS = new Set(['home', 'about', 'bus_travellers', 'contact', 'footer']);

function parseJsonSafe(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return {};
  }
}

async function getAllContent(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM website_content');
    const mapped = {};
    for (const row of rows) {
      mapped[row.section_key] = {
        ...row,
        content_json: parseJsonSafe(row.content_json),
      };
    }
    res.json({ success: true, data: mapped });
  } catch (error) {
    next(error);
  }
}

async function updateSectionContent(req, res, next) {
  try {
    const section = String(req.params.section || '').trim();
    if (!VALID_SECTIONS.has(section)) {
      throw new AppError(`Invalid content section: ${section}`, 400);
    }

    const [existingRows] = await pool.query(
      'SELECT * FROM website_content WHERE section_key = ? LIMIT 1',
      [section]
    );
    const existing = existingRows[0] || { title: '', subtitle: '', content_json: {} };
    const existingJson = parseJsonSafe(existing.content_json);

    let incomingJson = {};
    if (req.body.content_json) {
      incomingJson =
        typeof req.body.content_json === 'string'
          ? parseJsonSafe(req.body.content_json)
          : req.body.content_json;
    }

    const mergedJson = { ...existingJson, ...incomingJson };

    // Handle uploaded image fields (e.g. hero_image, about_image_1, about_image_2, banner_image, tea_image)
    const files = req.files || {};
    for (const [fieldName, fileList] of Object.entries(files)) {
      if (Array.isArray(fileList) && fileList.length > 0) {
        const newUrl = toPublicUploadUrl('content', fileList[0].filename);
        removeUploadedFileIfLocal(existingJson[fieldName]);
        mergedJson[fieldName] = newUrl;
      }
    }

    const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
    const subtitle =
      req.body.subtitle !== undefined ? String(req.body.subtitle).trim() : existing.subtitle;

    await pool.query(
      `INSERT INTO website_content (section_key, title, subtitle, content_json, updated_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         subtitle = VALUES(subtitle),
         content_json = VALUES(content_json),
         updated_by = VALUES(updated_by)`,
      [section, title, subtitle, JSON.stringify(mergedJson), req.admin.id]
    );

    const [updatedRows] = await pool.query(
      'SELECT * FROM website_content WHERE section_key = ? LIMIT 1',
      [section]
    );
    const updated = updatedRows[0];

    res.json({
      success: true,
      message: `Updated ${section.replace('_', ' ')} content successfully.`,
      data: {
        ...updated,
        content_json: parseJsonSafe(updated.content_json),
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllContent,
  updateSectionContent,
};
