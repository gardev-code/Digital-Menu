'use strict';

// ─────────────────────────────────────────────
// restaurantProfileValidator
//
// Pure input validation for restaurant profile
// requests. No HTTP logic, no database calls.
// Returns an error message string or null.
// Follows the same pattern as categoryValidator.js
// and menuValidator.js.
// ─────────────────────────────────────────────

const MAX_DESC_LEN       = 2000;
const MAX_SHORT_LEN      = 100;
const MAX_ADDRESS_LEN    = 500;
const MAX_URL_LEN        = 500;
const MAX_WHATSAPP_LEN   = 30;
const HEX_COLOR_REGEX    = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
const URL_REGEX          = /^https?:\/\/.+/;

/**
 * Validate a URL string.
 * @param {string} url
 * @returns {boolean}
 */
const isValidUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  return URL_REGEX.test(url.trim()) && url.trim().length <= MAX_URL_LEN;
};

/**
 * Validate profile creation input.
 * All fields are optional on create — profile can start empty.
 * @param {Object} body
 * @returns {string|null}
 */
const validateCreate = (body) => {
  return _validateFields(body);
};

/**
 * Validate profile update input.
 * At least one field must be present.
 * @param {Object} body
 * @returns {string|null}
 */
const validateUpdate = (body) => {
  const updatableFields = [
    'description_en', 'description_am', 'business_type',
    'country', 'city', 'address',
    'google_maps_url', 'latitude', 'longitude',
    'website_url', 'facebook_url', 'instagram_url',
    'tiktok_url', 'telegram_url', 'whatsapp_number',
    'working_hours', 'is_open',
    'primary_color', 'secondary_color', 'theme_settings',
  ];

  const hasAnyField = updatableFields.some(f => body[f] !== undefined);
  if (!hasAnyField) {
    return 'No valid fields provided for update.';
  }

  return _validateFields(body);
};

/**
 * Shared field validation used by both create and update.
 * @param {Object} body
 * @returns {string|null}
 */
const _validateFields = (body) => {
  const {
    description_en, description_am,
    business_type,
    country, city, address,
    google_maps_url,
    latitude, longitude,
    website_url,
    facebook_url, instagram_url,
    tiktok_url, telegram_url,
    whatsapp_number,
    working_hours, is_open,
    primary_color, secondary_color,
    theme_settings,
  } = body;

  // ── Descriptions ──────────────────────────
  if (description_en !== undefined && description_en !== null) {
    if (typeof description_en !== 'string') return 'description_en must be a string.';
    if (description_en.trim().length > MAX_DESC_LEN) {
      return `description_en must not exceed ${MAX_DESC_LEN} characters.`;
    }
  }

  if (description_am !== undefined && description_am !== null) {
    if (typeof description_am !== 'string') return 'description_am must be a string.';
    if (description_am.trim().length > MAX_DESC_LEN) {
      return `description_am must not exceed ${MAX_DESC_LEN} characters.`;
    }
  }

  // ── Business type ─────────────────────────
  if (business_type !== undefined && business_type !== null) {
    if (typeof business_type !== 'string') return 'business_type must be a string.';
    if (business_type.trim().length > MAX_SHORT_LEN) {
      return `business_type must not exceed ${MAX_SHORT_LEN} characters.`;
    }
  }

  // ── Location ──────────────────────────────
  if (country !== undefined && country !== null) {
    if (typeof country !== 'string') return 'country must be a string.';
    if (country.trim().length > MAX_SHORT_LEN) {
      return `country must not exceed ${MAX_SHORT_LEN} characters.`;
    }
  }

  if (city !== undefined && city !== null) {
    if (typeof city !== 'string') return 'city must be a string.';
    if (city.trim().length > MAX_SHORT_LEN) {
      return `city must not exceed ${MAX_SHORT_LEN} characters.`;
    }
  }

  if (address !== undefined && address !== null) {
    if (typeof address !== 'string') return 'address must be a string.';
    if (address.trim().length > MAX_ADDRESS_LEN) {
      return `address must not exceed ${MAX_ADDRESS_LEN} characters.`;
    }
  }

  // ── Coordinates ───────────────────────────
  if (latitude !== undefined && latitude !== null) {
    const lat = parseFloat(latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      return 'latitude must be a valid number between -90 and 90.';
    }
  }

  if (longitude !== undefined && longitude !== null) {
    const lng = parseFloat(longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      return 'longitude must be a valid number between -180 and 180.';
    }
  }

  // ── URLs ──────────────────────────────────
  const urlFields = {
    google_maps_url, website_url,
    facebook_url, instagram_url,
    tiktok_url, telegram_url,
  };

  for (const [fieldName, value] of Object.entries(urlFields)) {
    if (value !== undefined && value !== null && value !== '') {
      if (!isValidUrl(value)) {
        return `${fieldName} must be a valid URL starting with http:// or https://.`;
      }
    }
  }

  // ── WhatsApp ──────────────────────────────
  if (whatsapp_number !== undefined && whatsapp_number !== null) {
    if (typeof whatsapp_number !== 'string') return 'whatsapp_number must be a string.';
    const cleaned = whatsapp_number.replace(/[\s\-().+]/g, '');
    if (!/^\d{7,15}$/.test(cleaned)) {
      return 'whatsapp_number must be a valid phone number (7–15 digits).';
    }
    if (whatsapp_number.length > MAX_WHATSAPP_LEN) {
      return `whatsapp_number must not exceed ${MAX_WHATSAPP_LEN} characters.`;
    }
  }

  // ── Working hours ─────────────────────────
  if (working_hours !== undefined && working_hours !== null) {
    if (typeof working_hours !== 'object' || Array.isArray(working_hours)) {
      return 'working_hours must be a JSON object.';
    }
  }

  // ── Is open ───────────────────────────────
  if (is_open !== undefined && is_open !== null) {
    if (typeof is_open !== 'boolean') {
      return 'is_open must be a boolean (true or false).';
    }
  }

  // ── Colors ────────────────────────────────
  if (primary_color !== undefined && primary_color !== null) {
    if (!HEX_COLOR_REGEX.test(primary_color)) {
      return 'primary_color must be a valid hex color (e.g. #7C6FF7 or #FFF).';
    }
  }

  if (secondary_color !== undefined && secondary_color !== null) {
    if (!HEX_COLOR_REGEX.test(secondary_color)) {
      return 'secondary_color must be a valid hex color (e.g. #4ADE80 or #FFF).';
    }
  }

  // ── Theme settings ────────────────────────
  if (theme_settings !== undefined && theme_settings !== null) {
    if (typeof theme_settings !== 'object' || Array.isArray(theme_settings)) {
      return 'theme_settings must be a JSON object.';
    }
  }

  return null;
};

module.exports = { validateCreate, validateUpdate };