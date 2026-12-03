class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  // Multer file upload errors
  if (err && err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB limit.'
        : err.message;
    return res.status(400).json({ success: false, message: msg });
  }

  // Zod validation errors
  if (err && err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // MySQL duplicate entry
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  // MySQL foreign key restriction
  if (err && err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      success: false,
      message: 'This record is referenced by other items and cannot be deleted.',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error.' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
