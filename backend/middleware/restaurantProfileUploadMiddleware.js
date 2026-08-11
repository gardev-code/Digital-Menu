'use strict';

const path   = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

// ─────────────────────────────────────────────
// restaurantProfileUpload
//
// Multer configuration for restaurant logo and
// cover image uploads. Follows the same pattern
// as upload.js (menu item images).
//
// Separate filename prefixes distinguish logos
// from cover images within the same folder.
// Future: swap diskStorage for memoryStorage +
// cloud SDK here without touching controllers.
// ─────────────────────────────────────────────

const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp',
];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const LOGO_DIR  = path.join(__dirname, '..', 'uploads', 'logos');
const COVER_DIR = path.join(__dirname, '..', 'uploads', 'logos');

// ── File filter ───────────────────────────────

const fileFilter = (_req, file, cb) => {
  const ext      = path.extname(file.originalname).toLowerCase();
  const mimeType = file.mimetype.toLowerCase();
  if (ALLOWED_EXTENSIONS.includes(ext) && ALLOWED_MIME_TYPES.includes(mimeType)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}.`), false);
  }
};

// ── Logo storage ──────────────────────────────

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LOGO_DIR),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    cb(null, `restaurant-logo-${Date.now()}-${uuidv4()}${ext}`);
  },
});

// ── Cover image storage ───────────────────────

const coverStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, COVER_DIR),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    cb(null, `restaurant-cover-${Date.now()}-${uuidv4()}${ext}`);
  },
});

// ── Multer instances ──────────────────────────

const uploadLogo = multer({
  storage: logoStorage, fileFilter,
  limits:  { fileSize: 5 * 1024 * 1024 },
});

const uploadCover = multer({
  storage: coverStorage, fileFilter,
  limits:  { fileSize: 5 * 1024 * 1024 },
});

module.exports = { uploadLogo, uploadCover, LOGO_DIR, COVER_DIR, ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES };