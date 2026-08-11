'use strict';

const fs   = require('fs');
const path = require('path');

const RestaurantModel        = require('../models/RestaurantModel');
const RestaurantProfileModel = require('../models/RestaurantProfileModel');
const {
  validateProfile,
  validateBranding,
  validateWorkingHours,
  validateCreateProfile,
} = require('../validators/restaurantProfileValidator');
const { LOGO_DIR, COVER_DIR } = require('../config/restaurantProfileUpload');

// ─────────────────────────────────────────────
// restaurantProfileController
//
// Handles profile, branding, working hours,
// logo, and cover image management.
//
// MULTI-TENANCY: restaurant_id always resolved
// from JWT — never from the client.
// ─────────────────────────────────────────────

// ── Helpers ───────────────────────────────────

const getRestaurantForUser = async (userId) => {
  const all = await RestaurantModel.getAllRestaurants();
  return all.find(r => r.user_id === userId) || null;
};

const buildFileUrl = (filename, folder = 'logos') =>
  `/uploads/${folder}/${filename}`;

const deletePhysicalFile = (fileUrl, dir) => {
  if (!fileUrl) return;
  try {
    const filename = path.basename(fileUrl);
    const filePath = path.join(dir, filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.error('[Profile] File delete error:', err.message);
  }
};

const cleanupUpload = (file) => {
  if (file) deletePhysicalFile(buildFileUrl(file.filename), LOGO_DIR);
};

// ─────────────────────────────────────────────
// getProfile
// GET /api/restaurant/profile
// ─────────────────────────────────────────────

const getProfile = async (req, res, next) => {
  try {
    const { role } = req.user;

    if (role === 'restaurant') {
      const restaurant = await getRestaurantForUser(req.user.id);
      if (!restaurant) {
        return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
      }

      let profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);

      // Auto-create empty profile if none exists
      if (!profile) {
        profile = await RestaurantProfileModel.create(restaurant.id);
      }

      return res.status(200).json({
        success: true,
        message: 'Profile retrieved successfully.',
        data:    profile,
      });
    }

    if (role === 'super_admin') {
      if (req.query.restaurant_id) {
        const rid = parseInt(req.query.restaurant_id, 10);
        if (isNaN(rid) || rid < 1) {
          return res.status(400).json({ success: false, message: 'Invalid restaurant_id.' });
        }
        const profile = await RestaurantProfileModel.findByRestaurantId(rid);
        if (!profile) {
          return res.status(404).json({ success: false, message: 'Profile not found for this restaurant.' });
        }
        return res.status(200).json({ success: true, message: 'Profile retrieved successfully.', data: profile });
      }

      const profiles = await RestaurantProfileModel.findAll({
        city:    req.query.city    || null,
        country: req.query.country || null,
      });
      return res.status(200).json({
        success: true,
        message: 'Profiles retrieved successfully.',
        count:   profiles.length,
        data:    profiles,
      });
    }

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// updateProfile
// PUT /api/restaurant/profile
// ─────────────────────────────────────────────

const updateProfile = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const validationError = validateProfile(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    // Auto-create profile if missing
    let existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) await RestaurantProfileModel.create(restaurant.id);

    const allowedFields = [
      'description_en','description_am','slogan_en','slogan_am',
      'business_type','website_url','whatsapp_number',
      'facebook_url','instagram_url','tiktok_url','telegram_url',
      'address','city','state_region','country','postal_code',
      'timezone','latitude','longitude','google_maps_url',
      'supported_languages','default_language','currency',
    ];

    const fields = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        fields[key] = typeof req.body[key] === 'string'
          ? req.body[key].trim()
          : req.body[key];
      }
    }

    if (fields.latitude  !== undefined) fields.latitude  = parseFloat(fields.latitude);
    if (fields.longitude !== undefined) fields.longitude = parseFloat(fields.longitude);

    const updated = await RestaurantProfileModel.updateProfile(restaurant.id, fields);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data:    updated,
    });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// getBranding
// GET /api/restaurant/profile/branding
// ─────────────────────────────────────────────

const getBranding = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    let profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) profile = await RestaurantProfileModel.create(restaurant.id);

    const branding = {
      theme_id:         profile.theme_id,
      theme_mode:       profile.theme_mode,
      primary_color:    profile.primary_color,
      secondary_color:  profile.secondary_color,
      accent_color:     profile.accent_color,
      background_color: profile.background_color,
      text_color:       profile.text_color,
    };

    return res.status(200).json({
      success: true,
      message: 'Branding retrieved successfully.',
      data:    branding,
    });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// updateBranding
// PUT /api/restaurant/profile/branding
// ─────────────────────────────────────────────

const updateBranding = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const validationError = validateBranding(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    let existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) await RestaurantProfileModel.create(restaurant.id);

    const fields = {};
    const brandingKeys = [
      'theme_id','theme_mode',
      'primary_color','secondary_color','accent_color',
      'background_color','text_color',
    ];
    for (const key of brandingKeys) {
      if (req.body[key] !== undefined) fields[key] = req.body[key];
    }

    const updated = await RestaurantProfileModel.updateBranding(restaurant.id, fields);

    return res.status(200).json({
      success: true,
      message: 'Branding updated successfully.',
      data:    updated,
    });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// getWorkingHours
// GET /api/restaurant/profile/hours
// ─────────────────────────────────────────────

const getWorkingHours = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    let profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) profile = await RestaurantProfileModel.create(restaurant.id);

    return res.status(200).json({
      success: true,
      message: 'Working hours retrieved successfully.',
      data: {
        working_hours: profile.working_hours || null,
        is_open:       profile.is_open,
      },
    });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// updateWorkingHours
// PUT /api/restaurant/profile/hours
// ─────────────────────────────────────────────

const updateWorkingHours = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const validationError = validateWorkingHours(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    let existing = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!existing) await RestaurantProfileModel.create(restaurant.id);

    const fields = {};
    if (req.body.working_hours !== undefined) fields.working_hours = req.body.working_hours;
    if (req.body.is_open       !== undefined) fields.is_open       = req.body.is_open;

    const updated = await RestaurantProfileModel.updateWorkingHours(restaurant.id, fields);

    return res.status(200).json({
      success: true,
      message: 'Working hours updated successfully.',
      data: {
        working_hours: updated.working_hours,
        is_open:       updated.is_open,
      },
    });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// uploadLogo
// POST /api/restaurant/profile/logo
// ─────────────────────────────────────────────

const uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No logo file provided. Use field name "logo".' });
    }

    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      cleanupUpload(req.file);
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    let profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) profile = await RestaurantProfileModel.create(restaurant.id);

    // Delete old logo file if one exists
    if (profile.logo_url) deletePhysicalFile(profile.logo_url, LOGO_DIR);

    const logoUrl = buildFileUrl(req.file.filename);
    const updated = await RestaurantProfileModel.updateLogo(restaurant.id, logoUrl);

    return res.status(200).json({
      success: true,
      message: 'Logo uploaded successfully.',
      data:    { id: updated.id, logo_url: updated.logo_url },
    });

  } catch (err) {
    cleanupUpload(req.file);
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
    if (!profile || !profile.logo_url) {
      return res.status(404).json({ success: false, message: 'No logo found for this restaurant.' });
    }

    deletePhysicalFile(profile.logo_url, LOGO_DIR);
    await RestaurantProfileModel.removeLogo(restaurant.id);

    return res.status(200).json({ success: true, message: 'Logo deleted successfully.' });

  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────
// uploadCover
// POST /api/restaurant/profile/cover
// ─────────────────────────────────────────────

const uploadCover = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No cover image provided. Use field name "cover".' });
    }

    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      cleanupUpload(req.file);
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    let profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile) profile = await RestaurantProfileModel.create(restaurant.id);

    if (profile.cover_url) deletePhysicalFile(profile.cover_url, COVER_DIR);

    const coverUrl = buildFileUrl(req.file.filename);
    const updated  = await RestaurantProfileModel.updateCover(restaurant.id, coverUrl);

    return res.status(200).json({
      success: true,
      message: 'Cover image uploaded successfully.',
      data:    { id: updated.id, cover_url: updated.cover_url },
    });

  } catch (err) {
    cleanupUpload(req.file);
    next(err);
  }
};

// ─────────────────────────────────────────────
// deleteCover
// DELETE /api/restaurant/profile/cover
// ─────────────────────────────────────────────

const deleteCover = async (req, res, next) => {
  try {
    const restaurant = await getRestaurantForUser(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant account not found.' });
    }

    const profile = await RestaurantProfileModel.findByRestaurantId(restaurant.id);
    if (!profile || !profile.cover_url) {
      return res.status(404).json({ success: false, message: 'No cover image found for this restaurant.' });
    }

    deletePhysicalFile(profile.cover_url, COVER_DIR);
    await RestaurantProfileModel.removeCover(restaurant.id);

    return res.status(200).json({ success: true, message: 'Cover image deleted successfully.' });

  } catch (err) { next(err); }
};

module.exports = {
  getProfile,
  updateProfile,
  getBranding,
  updateBranding,
  getWorkingHours,
  updateWorkingHours,
  uploadLogo,
  deleteLogo,
  uploadCover,
  deleteCover,
};