'use strict';

const { Router }    = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const ctrl           = require('../controllers/restaurantProfileController');


const {
  uploadLogo,
  uploadCover,
} = require('../middleware/restaurantProfileUploadMiddleware');

// ─────────────────────────────────────────────
// Restaurant Profile Routes
//
// Mount point: /api/restaurant
// Register in app.js:
//   app.use('/api/restaurant', require('./routes/restaurantProfileRoutes'));
//
// All routes require JWT.
// Write routes require restaurant role.
// Super admin can GET profile with ?restaurant_id.
// ─────────────────────────────────────────────

const router = Router();
router.use(authMiddleware);

// ── Profile ───────────────────────────────────
router.get('/profile',    roleMiddleware('restaurant', 'super_admin'), ctrl.getProfile);
router.put('/profile',    roleMiddleware('restaurant'),                ctrl.updateProfile);

// ── Branding ──────────────────────────────────
router.get('/profile/branding', roleMiddleware('restaurant'),         ctrl.getBranding);
router.put('/profile/branding', roleMiddleware('restaurant'),         ctrl.updateBranding);

// ── Working Hours ─────────────────────────────
router.get('/profile/hours', roleMiddleware('restaurant'),            ctrl.getWorkingHours);
router.put('/profile/hours', roleMiddleware('restaurant'),            ctrl.updateWorkingHours);

// ── Logo ──────────────────────────────────────
router.post(
  '/profile/logo',
  roleMiddleware('restaurant'),
  uploadLogo.single('logo'),
  ctrl.uploadLogo
);
router.delete('/profile/logo', roleMiddleware('restaurant'),                        ctrl.deleteLogo);

// ── Cover Image ───────────────────────────────
router.post(
  '/profile/cover',
  roleMiddleware('restaurant'),
  uploadCover.single('cover'),
  ctrl.uploadCover
);
router.delete('/profile/cover', roleMiddleware('restaurant'),                        ctrl.deleteCover);

module.exports = router;