'use strict';

const { uploadLogo, uploadCover } = require('../config/restaurantProfileUpload');

// ─────────────────────────────────────────────
// restaurantProfileUploadMiddleware
//
// Wraps multer's single-file upload for logo
// and cover image in Express middleware that
// converts multer errors into consistent API
// error responses.
//
// Follows the same pattern as uploadMiddleware.js
// but provides two separate middleware functions
// for the two different upload types.
// ─────────────────────────────────────────────

/**
 * Shared error handler for multer errors.
 * @param {Error} err
 * @param {import('express').Response} res
 * @param {Function} next
 */
const handleUploadError = (err, res, next) => {
  if (!err) return next();

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'File too large. Maximum allowed size is 5MB.',
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: 'Unexpected field name. Use "logo" or "cover_image" as the form field name.',
    });
  }

  if (err.message && err.message.startsWith('Invalid file type')) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(400).json({
    success: false,
    message: err.message || 'File upload failed.',
  });
};

/**
 * Middleware for logo upload.
 * Form-data field name must be "logo".
 *
 * @type {import('express').RequestHandler}
 */
const logoUploadMiddleware = (req, res, next) => {
  uploadLogo.single('logo')(req, res, (err) => {
    handleUploadError(err, res, next);
  });
};

/**
 * Middleware for cover image upload.
 * Form-data field name must be "cover_image".
 *
 * @type {import('express').RequestHandler}
 */
const coverUploadMiddleware = (req, res, next) => {
  uploadCover.single('cover_image')(req, res, (err) => {
    handleUploadError(err, res, next);
  });
};

module.exports = { logoUploadMiddleware, coverUploadMiddleware };