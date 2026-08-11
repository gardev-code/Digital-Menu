'use strict';

// ─────────────────────────────────────────────
// restaurantProfileValidator
//
// Validates restaurant profile, branding, and
// working hours input. Returns error string or null.
// Follows the same pattern as categoryValidator.js.
// ─────────────────────────────────────────────

const VALID_LANGUAGES  = ['en', 'am'];
const VALID_THEME_MODES = ['light', 'dark'];
const VALID_THEMES     = [
  'ethiopian-classic', 'modern-minimal', 'luxury',
  'natural', 'dark-elegant', 'custom',
];
const VALID_DAYS       = [
  'monday','tuesday','wednesday','thursday',
  'friday','saturday','sunday',
];
const HEX_COLOR_REGEX  = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
const URL_REGEX        = /^https?:\/\/.+/;
const EMAIL_REGEX      = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_REGEX       = /^([01]\d|2[0-3]):([0-5]\d)$/; // HH:MM 24h

const isValidUrl   = (v) => v && URL_REGEX.test(v.trim()) && v.trim().length <= 500;
const isValidColor = (v) => v && HEX_COLOR_REGEX.test(v);

// ─────────────────────────────────────────────
// validateProfile
// Used by PUT /api/restaurant/profile
// ─────────────────────────────────────────────

const validateProfile = (body) => {
  const {
    description_en, description_am,
    slogan_en, slogan_am,
    business_type,
    website_url, whatsapp_number,
    facebook_url, instagram_url, tiktok_url, telegram_url,
    address, city, state_region, country, postal_code,
    timezone, latitude, longitude, google_maps_url,
    supported_languages, default_language,
    currency,
  } = body;

  const updatable = [
    'description_en','description_am','slogan_en','slogan_am',
    'business_type','website_url','whatsapp_number',
    'facebook_url','instagram_url','tiktok_url','telegram_url',
    'address','city','state_region','country','postal_code',
    'timezone','latitude','longitude','google_maps_url',
    'supported_languages','default_language','currency',
  ];

  const hasAny = updatable.some(f => body[f] !== undefined);
  if (!hasAny) return 'No valid fields provided for update.';

  // ── Descriptions & slogans ────────────────
  if (description_en !== undefined && description_en !== null) {
    if (typeof description_en !== 'string') return 'description_en must be a string.';
    if (description_en.trim().length > 2000) return 'description_en must not exceed 2000 characters.';
  }
  if (description_am !== undefined && description_am !== null) {
    if (typeof description_am !== 'string') return 'description_am must be a string.';
    if (description_am.trim().length > 2000) return 'description_am must not exceed 2000 characters.';
  }
  if (slogan_en !== undefined && slogan_en !== null) {
    if (typeof slogan_en !== 'string') return 'slogan_en must be a string.';
    if (slogan_en.trim().length > 300) return 'slogan_en must not exceed 300 characters.';
  }
  if (slogan_am !== undefined && slogan_am !== null) {
    if (typeof slogan_am !== 'string') return 'slogan_am must be a string.';
    if (slogan_am.trim().length > 300) return 'slogan_am must not exceed 300 characters.';
  }

  // ── Business type ─────────────────────────
  if (business_type !== undefined && business_type !== null) {
    if (typeof business_type !== 'string') return 'business_type must be a string.';
    if (business_type.trim().length > 100) return 'business_type must not exceed 100 characters.';
  }

  // ── URLs ──────────────────────────────────
  const urlFields = { website_url, facebook_url, instagram_url, tiktok_url, telegram_url, google_maps_url };
  for (const [field, val] of Object.entries(urlFields)) {
    if (val !== undefined && val !== null && val !== '') {
      if (!isValidUrl(val)) return `${field} must be a valid URL starting with http:// or https://.`;
    }
  }

  // ── WhatsApp ──────────────────────────────
  if (whatsapp_number !== undefined && whatsapp_number !== null) {
    const cleaned = String(whatsapp_number).replace(/[\s\-().+]/g, '');
    if (!/^\d{7,15}$/.test(cleaned)) return 'whatsapp_number must be a valid phone number (7-15 digits).';
  }

  // ── Location strings ──────────────────────
  const strFields = { address: 500, city: 100, state_region: 100, country: 100, postal_code: 20, timezone: 100 };
  for (const [field, maxLen] of Object.entries(strFields)) {
    const val = body[field];
    if (val !== undefined && val !== null) {
      if (typeof val !== 'string') return `${field} must be a string.`;
      if (val.trim().length > maxLen) return `${field} must not exceed ${maxLen} characters.`;
    }
  }

  // ── Coordinates ───────────────────────────
  if (latitude !== undefined && latitude !== null) {
    const lat = parseFloat(latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) return 'latitude must be between -90 and 90.';
  }
  if (longitude !== undefined && longitude !== null) {
    const lng = parseFloat(longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) return 'longitude must be between -180 and 180.';
  }

  // ── Languages ─────────────────────────────
  if (supported_languages !== undefined) {
    if (!Array.isArray(supported_languages)) return 'supported_languages must be an array.';
    if (supported_languages.length === 0) return 'supported_languages must contain at least one language.';
    for (const lang of supported_languages) {
      if (!VALID_LANGUAGES.includes(lang)) return `Unsupported language "${lang}". Supported: ${VALID_LANGUAGES.join(', ')}.`;
    }
  }
  if (default_language !== undefined) {
    if (!VALID_LANGUAGES.includes(default_language)) return `default_language must be one of: ${VALID_LANGUAGES.join(', ')}.`;
    if (supported_languages && !supported_languages.includes(default_language)) {
      return 'default_language must be included in supported_languages.';
    }
  }

  // ── Currency ──────────────────────────────
  if (currency !== undefined && currency !== null) {
    if (typeof currency !== 'string' || !currency.trim()) return 'currency must be a non-empty string.';
    if (currency.trim().length > 10) return 'currency must not exceed 10 characters.';
  }

  return null;
};

// ─────────────────────────────────────────────
// validateBranding
// Used by PUT /api/restaurant/profile/branding
// ─────────────────────────────────────────────

const validateBranding = (body) => {
  const {
    theme_id, theme_mode,
    primary_color, secondary_color,
    accent_color, background_color, text_color,
  } = body;

  const updatable = [
    'theme_id','theme_mode',
    'primary_color','secondary_color',
    'accent_color','background_color','text_color',
  ];
  const hasAny = updatable.some(f => body[f] !== undefined);
  if (!hasAny) return 'No valid branding fields provided for update.';

  if (theme_id !== undefined && !VALID_THEMES.includes(theme_id)) {
    return `theme_id must be one of: ${VALID_THEMES.join(', ')}.`;
  }
  if (theme_mode !== undefined && !VALID_THEME_MODES.includes(theme_mode)) {
    return `theme_mode must be one of: ${VALID_THEME_MODES.join(', ')}.`;
  }

  const colorFields = { primary_color, secondary_color, accent_color, background_color, text_color };
  for (const [field, val] of Object.entries(colorFields)) {
    if (val !== undefined && val !== null) {
      if (!isValidColor(val)) return `${field} must be a valid hex color (e.g. #8B4513 or #FFF).`;
    }
  }

  return null;
};

// ─────────────────────────────────────────────
// validateWorkingHours
// Used by PUT /api/restaurant/profile/hours
// ─────────────────────────────────────────────

const validateWorkingHours = (body) => {
  const { working_hours, is_open } = body;

  if (working_hours === undefined && is_open === undefined) {
    return 'Provide working_hours or is_open.';
  }

  if (is_open !== undefined && typeof is_open !== 'boolean') {
    return 'is_open must be a boolean.';
  }

  if (working_hours !== undefined) {
    if (typeof working_hours !== 'object' || Array.isArray(working_hours)) {
      return 'working_hours must be a JSON object.';
    }

    for (const day of Object.keys(working_hours)) {
      if (!VALID_DAYS.includes(day)) {
        return `Invalid day "${day}". Allowed: ${VALID_DAYS.join(', ')}.`;
      }

      const slot = working_hours[day];
      if (typeof slot !== 'object' || slot === null) {
        return `working_hours.${day} must be an object.`;
      }
      if (typeof slot.is_open !== 'boolean') {
        return `working_hours.${day}.is_open must be a boolean.`;
      }

      if (slot.is_open) {
        if (!slot.open || !TIME_REGEX.test(slot.open)) {
          return `working_hours.${day}.open must be a valid time in HH:MM format (24h).`;
        }
        if (!slot.close || !TIME_REGEX.test(slot.close)) {
          return `working_hours.${day}.close must be a valid time in HH:MM format (24h).`;
        }
        // Ensure open < close
        if (slot.open >= slot.close) {
          return `working_hours.${day}: opening time must be before closing time.`;
        }
      }
    }
  }

  return null;
};

// ─────────────────────────────────────────────
// validateCreateProfile
// Used by POST /api/restaurant/profile (create)
// ─────────────────────────────────────────────

const validateCreateProfile = (body) => {
  // All fields optional on create — allow empty body
  // But still validate anything that is provided
  if (Object.keys(body).length === 0) return null;

  // Run profile validation but make it lenient (no "no fields" error)
  const profileFields = [
    'description_en','description_am','slogan_en','slogan_am',
    'business_type','website_url','whatsapp_number',
    'facebook_url','instagram_url','tiktok_url','telegram_url',
    'address','city','state_region','country','postal_code',
    'timezone','latitude','longitude','google_maps_url',
    'supported_languages','default_language','currency',
  ];

  const hasProfileField = profileFields.some(f => body[f] !== undefined);
  if (hasProfileField) {
    // Temporarily add a dummy field so validateProfile doesn't error on "no fields"
    const testBody = { ...body, _dummy: true };
    // Remove the dummy check by running the inner field checks only
    return _validateProfileFields(body);
  }
  return null;
};

// Internal: runs field-level checks without the "no fields" guard
const _validateProfileFields = (body) => {
  // Re-run all field checks from validateProfile except the hasAny check
  const clone = { ...body };
  // Inject a dummy to pass the hasAny guard in validateProfile
  clone.__forcePass = true;
  const result = validateProfile({ ...clone, description_en: clone.description_en });
  // validateProfile will return 'No valid fields' only when truly empty
  if (result === 'No valid fields provided for update.') return null;
  return result;
};

module.exports = {
  validateProfile,
  validateBranding,
  validateWorkingHours,
  validateCreateProfile,
};