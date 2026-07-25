'use strict';

const { Router }    = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const restaurantProfileController = require('../controllers/restaurantProfileController');
const {
  logoUploadMiddleware,
  coverUploadMiddleware,
} = require('../middleware/restaurantProfileUploadMiddleware');

// ─────────────────────────────────────────────
// Restaurant Profile Routes
//
// Mount point: /api/restaurant
// Register in app.js:
//   app.use('/api/restaurant', require('./routes/restaurantProfileRoutes'));
//
// Authorization:
//   POST   /profile              → restaurant only
//   GET    /profile              → restaurant + super_admin
//   PUT    /profile              → restaurant only
//   POST   /profile/logo         → restaurant only
//   POST   /profile/cover-image  → restaurant only
//   DELETE /profile/logo         → restaurant only
//   DELETE /profile/cover-image  → restaurant only
//
// restaurant_id is NEVER sourced from the client.
// Always resolved server-side from the JWT.
// ─────────────────────────────────────────────

const router = Router();

// All routes require a valid JWT
router.use(authMiddleware);

/**
 * POST /api/restaurant/profile
 * Create a new restaurant profile.
 * Body: { description_en?, description_am?, business_type?,
 *         country?, city?, address? }
 */
router.post(
  '/profile',
  roleMiddleware('restaurant'),
  restaurantProfileController.createProfile
);

/**
 * GET /api/restaurant/profile
 * Restaurant: returns own profile.
 * Super Admin: returns all profiles (supports ?restaurant_id, ?city, ?is_open).
 */
router.get(
  '/profile',
  roleMiddleware('restaurant', 'super_admin'),
  restaurantProfileController.getProfile
);

/**
 * PUT /api/restaurant/profile
 * Update the authenticated restaurant's profile.
 * Body: any combination of updatable fields.
 */
router.put(
  '/profile',
  roleMiddleware('restaurant'),
  restaurantProfileController.updateProfile
);

/**
 * POST /api/restaurant/profile/logo
 * Upload or replace the restaurant logo.
 * Form-data field: logo
 */
router.post(
  '/profile/logo',
  roleMiddleware('restaurant'),
  logoUploadMiddleware,
  restaurantProfileController.uploadLogo
);

/**
 * POST /api/restaurant/profile/cover-image
 * Upload or replace the restaurant cover image.
 * Form-data field: cover_image
 */
router.post(
  '/profile/cover-image',
  roleMiddleware('restaurant'),
  coverUploadMiddleware,
  restaurantProfileController.uploadCoverImage
);

/**
 * DELETE /api/restaurant/profile/logo
 * Delete the restaurant logo and clear logo_url.
 */
router.delete(
  '/profile/logo',
  roleMiddleware('restaurant'),
  restaurantProfileController.deleteLogo
);

/**
 * DELETE /api/restaurant/profile/cover-image
 * Delete the cover image and clear cover_image_url.
 */
router.delete(
  '/profile/cover-image',
  roleMiddleware('restaurant'),
  restaurantProfileController.deleteCoverImage
);

module.exports = router;