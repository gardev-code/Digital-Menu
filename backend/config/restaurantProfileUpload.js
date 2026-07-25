'use strict';

const path   = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

// ─────────────────────────────────────────────
// restaurantProfileUpload
//
// Multer configuration for restaurant logo and
// cover image uploads.
//
// Follows the same pattern as upload.js but uses
// a dedicated folder and filename prefix for
// restaurant branding assets.
//
// Future cloud migration: replace diskStorage
// with memoryStorage + cloud SDK here.
// ─────────────────────────────────────────────

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const LOGO_DIR       = path.join(__dirname, '..', 'uploads', 'logos');
const COVER_DIR      = path.join(__dirname, '..', 'uploads', 'logos'); // same folder, different prefix

// ── File filter ───────────────────────────────

const fileFilter = (_req, file, cb) => {
  const ext      = path.extname(file.originalname).toLowerCase();
  const mimeType = file.mimetype.toLowerCase();

  if (
    ALLOWED_EXTENSIONS.includes(ext) &&
    ALLOWED_MIME_TYPES.includes(mimeType)
  ) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}.`
      ),
      false
    );
  }
};

// ── Logo storage ──────────────────────────────

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LOGO_DIR),
  filename: (_req, file, cb) => {
    const ext      = path.extname(file.originalname).toLowerCase();
    const safeName = `restaurant-logo-${Date.now()}-${uuidv4()}${ext}`;
    cb(null, safeName);
  },
});

// ── Cover image storage ───────────────────────

const coverStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, COVER_DIR),
  filename: (_req, file, cb) => {
    const ext      = path.extname(file.originalname).toLowerCase();
    const safeName = `restaurant-cover-${Date.now()}-${uuidv4()}${ext}`;
    cb(null, safeName);
  },
});

// ── Multer instances ──────────────────────────

const uploadLogo = multer({
  storage:    logoStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

const uploadCover = multer({
  storage:    coverStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

module.exports = {
  uploadLogo,
  uploadCover,
  LOGO_DIR,
  COVER_DIR,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
};