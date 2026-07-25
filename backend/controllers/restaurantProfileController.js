'use strict';

const fs   = require('fs');
const path = require('path');

const RestaurantModel        = require('../models/RestaurantModel');
const RestaurantProfileModel = require('../models/RestaurantProfileModel');
const { validateCreate, validateUpdate } = require('../validators/restaurantProfileValidator');
const { LOGO_DIR, COVER_DIR } = require('../config/restaurantProfileUpload');

// ─────────────────────────────────────────────
// restaurantProfileController
//
// Handles all restaurant profile and branding
// management requests.
//
// MULTI-TENANCY: restaurant_id is ALWAYS resolved
// server-side from the JWT — never from the client.
//
// FILE SAFETY: physical files are always deleted
// on replace or remove to prevent orphaned files.
// ─────────────────────────────────────────────

// ── Internal helpers ──────────────────────────

/**
 * Resolve the restaurant linked to the authenticated user.
 * @param {number} userId - req.user.id (from JWT)
 * @returns {Promise<Object|null>}
 */
const getRestaurantForUser = async (userId) => {
  const all = await RestaurantModel.getAllRestaurants();
  return all.find(r => r.user_id === userId) || null;
};

/**
 * Build the public-facing URL from a filename.
 * @param {string} filename
 * @param {string} type - 'logos'
 * @returns {string}
 */
const buildFileUrl = (filename, type = 'logos') => {
  return `/uploads/${type}/${filename}`;
};

/**
 * Safely delete a physical file.
 * Does not throw if the file is already missing.
 * @param {string} fileUrl - stored URL value
 * @param {string} dir     - physical directory
 */
const deletePhysicalFile = (fileUrl, dir) => {
  if (!fileUrl) return;
  try {
    const filename = path.basename(fileUrl);
    const filePath = path.join(dir, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('[Profile] Failed to delete physical file:', err.message);
  }
};

// ─────────────────────────────────────────────
// createProfile
// POST /api/restaurant/profile
// ─────────────────────────────────────────────

/**
 * Create a new restaurant profile.
 * restaurant_id is resolved from JWT — never from client.
 * Rejects with 409 if profile already exists.
 */
const createProfile = async (req, res, next) => {
  try {
    // ── 1. Resolve restaurant ─────────────────
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant account not found. Please contact your administrator.',
      });
    }

    // ── 2. Check if profile already exists ────
    const existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A profile already exists for this restaurant. Use PUT to update it.',
      });
    }

    // ── 3. Validate input ─────────────────────
    const validationError = validateCreate(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      description_en, description_am,
      business_type, country, city, address,
    } = req.body;

    // ── 4. Create profile ─────────────────────
    const profile = await RestaurantProfileModel.create({
      restaurant_id:  restaurant.id,
      description_en: description_en ? description_en.trim() : null,
      description_am: description_am ? description_am.trim() : null,
      business_type:  business_type  ? business_type.trim()  : null,
      country:        country        ? country.trim()        : null,
      city:           city           ? city.trim()           : null,
      address:        address        ? address.trim()        : null,
    });

    return res.status(201).json({
      success: true,
      message: 'Restaurant profile created successfully.',
      data:    profile,
    });

  } catch (err) {
    // Unique constraint violation — profile already exists
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'A profile already exists for this restaurant.',
      });
    }
    next(err);
  }
};

// ─────────────────────────────────────────────
// getProfile
// GET /api/restaurant/profile
// ─────────────────────────────────────────────

/**
 * Return the authenticated restaurant's profile.
 * Super admin may pass ?restaurant_id to view any profile.
 */
const getProfile = async (req, res, next) => {
  try {
    const { role } = req.user;
    let profile;

    if (role === 'restaurant') {
      const restaurant = await getRestaurantForUser(req.user.id);
      if (!restaurant) {
        return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
      }
      profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);

    } else if (role === 'super_admin') {
      if (req.query.restaurant_id) {
        const rid = parseInt(req.query.restaurant_id, 10);
        if (isNaN(rid) || rid < 1) {
          return res.status(400).json({ success: false, message: 'Invalid restaurant_id.' });
        }
        profile = await RestaurantProfileModel.findByRestaurantId(rid);
      } else {
        // No filter — return all profiles
        const filters = {};
        if (req.query.city)    filters.city    = req.query.city;
        if (req.query.is_open) filters.is_open = req.query.is_open === 'true';

        const profiles = await RestaurantProfileModel.findAll(filters);
        return res.status(200).json({
          success: true,
          message: 'Restaurant profiles retrieved successfully.',
          count:   profiles.length,
          data:    profiles,
        });
      }
    }

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant profile not found. Create one first.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Restaurant profile retrieved successfully.',
      data:    profile,
    });

  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// updateProfile
// PUT /api/restaurant/profile
// ─────────────────────────────────────────────

/**
 * Update the authenticated restaurant's profile.
 * Only provided fields are changed.
 */
const updateProfile = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    // Ensure profile exists before updating
    const existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant profile not found. Create one first using POST /api/restaurant/profile.',
      });
    }

    // Validate input
    const validationError = validateUpdate(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    // Build fields object — trim strings where appropriate
    const stringFields = [
      'description_en', 'description_am', 'business_type',
      'country', 'city', 'address',
      'google_maps_url', 'website_url',
      'facebook_url', 'instagram_url',
      'tiktok_url', 'telegram_url', 'whatsapp_number',
      'primary_color', 'secondary_color',
    ];

    const fields = {};

    for (const key of stringFields) {
      if (req.body[key] !== undefined) {
        fields[key] = req.body[key] !== null ? String(req.body[key]).trim() : null;
      }
    }

    // Numeric fields
    if (req.body.latitude !== undefined) {
      fields.latitude = req.body.latitude !== null ? parseFloat(req.body.latitude) : null;
    }
    if (req.body.longitude !== undefined) {
      fields.longitude = req.body.longitude !== null ? parseFloat(req.body.longitude) : null;
    }

    // Boolean
    if (req.body.is_open !== undefined) {
      fields.is_open = req.body.is_open;
    }

    // JSON objects
    if (req.body.working_hours !== undefined) {
      fields.working_hours = req.body.working_hours;
    }
    if (req.body.theme_settings !== undefined) {
      fields.theme_settings = req.body.theme_settings;
    }

    const updated = await RestaurantProfileModel.update(restaurant.id, fields);

    return res.status(200).json({
      success: true,
      message: 'Restaurant profile updated successfully.',
      data:    updated,
    });

  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// uploadLogo
// POST /api/restaurant/profile/logo
// ─────────────────────────────────────────────

/**
 * Upload or replace the restaurant logo.
 * Old file is deleted when replacing.
 */
const uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No logo file provided. Include a file under the "logo" field.',
      });
    }

    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      deletePhysicalFile(buildFileUrl(req.file.filename), LOGO_DIR);
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) {
      deletePhysicalFile(buildFileUrl(req.file.filename), LOGO_DIR);
      return res.status(404).json({
        success: false,
        message: 'Restaurant profile not found. Create a profile first.',
      });
    }

    // Delete old logo if one exists
    if (existing.logo_url) {
      deletePhysicalFile(existing.logo_url, LOGO_DIR);
    }

    const logoUrl = buildFileUrl(req.file.filename);
    const updated = await RestaurantProfileModel.updateLogo(restaurant.id, logoUrl);

    return res.status(200).json({
      success: true,
      message: 'Logo uploaded successfully.',
      data: { id: updated.id, logo_url: updated.logo_url },
    });

  } catch (err) {
    if (req.file) deletePhysicalFile(buildFileUrl(req.file.filename), LOGO_DIR);
    next(err);
  }
};

// ─────────────────────────────────────────────
// uploadCoverImage
// POST /api/restaurant/profile/cover-image
// ─────────────────────────────────────────────

/**
 * Upload or replace the restaurant cover image.
 * Old file is deleted when replacing.
 */
const uploadCoverImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No cover image provided. Include a file under the "cover_image" field.',
      });
    }

    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      deletePhysicalFile(buildFileUrl(req.file.filename), COVER_DIR);
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) {
      deletePhysicalFile(buildFileUrl(req.file.filename), COVER_DIR);
      return res.status(404).json({
        success: false,
        message: 'Restaurant profile not found. Create a profile first.',
      });
    }

    // Delete old cover image if one exists
    if (existing.cover_image_url) {
      deletePhysicalFile(existing.cover_image_url, COVER_DIR);
    }

    const coverUrl = buildFileUrl(req.file.filename);
    const updated  = await RestaurantProfileModel.updateCoverImage(restaurant.id, coverUrl);

    return res.status(200).json({
      success: true,
      message: 'Cover image uploaded successfully.',
      data: { id: updated.id, cover_image_url: updated.cover_image_url },
    });

  } catch (err) {
    if (req.file) deletePhysicalFile(buildFileUrl(req.file.filename), COVER_DIR);
    next(err);
  }
};

// ─────────────────────────────────────────────
// deleteLogo
// DELETE /api/restaurant/profile/logo
// ─────────────────────────────────────────────

const deleteLogo = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Restaurant profile not found.' });
    }

    if (!profile.logo_url) {
      return res.status(404).json({ success: false, message: 'This restaurant has no logo.' });
    }

    deletePhysicalFile(profile.logo_url, LOGO_DIR);
    await RestaurantProfileModel.removeLogo(restaurant.id);

    return res.status(200).json({
      success: true,
      message: 'Logo deleted successfully.',
    });

  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// deleteCoverImage
// DELETE /api/restaurant/profile/cover-image
// ─────────────────────────────────────────────

const deleteCoverImage = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Restaurant profile not found.' });
    }

    if (!profile.cover_image_url) {
      return res.status(404).json({ success: false, message: 'This restaurant has no cover image.' });
    }

    deletePhysicalFile(profile.cover_image_url, COVER_DIR);
    await RestaurantProfileModel.removeCoverImage(restaurant.id);

    return res.status(200).json({
      success: true,
      message: 'Cover image deleted successfully.',
    });

  } catch (err) {
    next(err);
  }
};

module.exports = {
  createProfile,
  getProfile,
  updateProfile,
  uploadLogo,
  uploadCoverImage,
  deleteLogo,
  deleteCoverImage,
};