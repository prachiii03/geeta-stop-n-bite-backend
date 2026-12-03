const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { AppError } = require('./errorHandler');

const UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');
const ALLOWED_FOLDERS = new Set(['menu', 'categories', 'gallery', 'content', 'settings']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createUploader(folder) {
  const safeFolder = ALLOWED_FOLDERS.has(folder) ? folder : 'gallery';
  const targetDir = path.join(UPLOAD_ROOT, safeFolder);
  ensureDir(targetDir);

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDir(targetDir);
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5 MB max
      files: 10,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
        return cb(new AppError('Only JPG, PNG, WebP, GIF, or SVG image files are allowed.', 400));
      }
      cb(null, true);
    },
  });
}

function toPublicUploadUrl(folder, filename) {
  return `/uploads/${folder}/${filename}`;
}

function removeUploadedFileIfLocal(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return;
  if (!imageUrl.startsWith('/uploads/') || imageUrl.startsWith('/uploads/seed/')) return;
  const relPath = imageUrl.replace(/^\/uploads\//, '');
  const absPath = path.resolve(UPLOAD_ROOT, relPath);
  if (absPath.startsWith(UPLOAD_ROOT) && fs.existsSync(absPath)) {
    fs.unlink(absPath, () => {});
  }
}

module.exports = {
  UPLOAD_ROOT,
  createUploader,
  toPublicUploadUrl,
  removeUploadedFileIfLocal,
};
