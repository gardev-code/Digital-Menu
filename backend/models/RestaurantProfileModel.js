'use strict';

const db = require('../config/db');

// ─────────────────────────────────────────────
// RestaurantProfileModel
//
// All database interactions for the
// `restaurant_profiles` table.
// One-to-one with restaurants.
//
// Every query is scoped to restaurant_id so
// cross-tenant access is impossible at the
// data layer.
//
// No HTTP logic — only SQL.
// ─────────────────────────────────────────────

/**
 * @typedef {Object} RestaurantProfile
 * @property {number}       id
 * @property {number}       restaurant_id
 * @property {string|null}  description_en
 * @property {string|null}  description_am
 * @property {string|null}  business_type
 * @property {string|null}  country
 * @property {string|null}  city
 * @property {string|null}  address
 * @property {string|null}  google_maps_url
 * @property {number|null}  latitude
 * @property {number|null}  longitude
 * @property {string|null}  website_url
 * @property {string|null}  facebook_url
 * @property {string|null}  instagram_url
 * @property {string|null}  tiktok_url
 * @property {string|null}  telegram_url
 * @property {string|null}  whatsapp_number
 * @property {Object|null}  working_hours
 * @property {boolean}      is_open
 * @property {string|null}  logo_url
 * @property {string|null}  cover_image_url
 * @property {string|null}  primary_color
 * @property {string|null}  secondary_color
 * @property {Object|null}  theme_settings
 * @property {Date}         created_at
 * @property {Date}         updated_at
 */

const RestaurantProfileModel = {

  // ─────────────────────────────────────────
  // create
  // ─────────────────────────────────────────

  /**
   * Create a new restaurant profile.
   * restaurant_id always comes from the JWT — never from client.
   * Prevents duplicate profiles via the UNIQUE constraint on
   * restaurant_id (the DB will throw a unique violation if
   * a profile already exists — handled in the controller).
   *
   * @param {Object} data
   * @param {number}      data.restaurant_id
   * @param {string|null} data.description_en
   * @param {string|null} data.description_am
   * @param {string|null} data.business_type
   * @param {string|null} data.country
   * @param {string|null} data.city
   * @param {string|null} data.address
   * @returns {Promise<RestaurantProfile>}
   */
  async create({
    restaurant_id,
    description_en  = null,
    description_am  = null,
    business_type   = null,
    country         = null,
    city            = null,
    address         = null,
  }) {
    const text = `
      INSERT INTO restaurant_profiles
        (restaurant_id, description_en, description_am,
         business_type, country, city, address)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const values = [
      restaurant_id,
      description_en, description_am,
      business_type,
      country, city, address,
    ];
    const { rows } = await db.query(text, values);
    return rows[0];
  },

  // ─────────────────────────────────────────
  // findByRestaurantId
  // ─────────────────────────────────────────

  /**
   * Return the profile belonging to a restaurant.
   * Joins with restaurants to include core restaurant data.
   * Returns null if no profile exists yet.
   *
   * @param {number} restaurant_id
   * @returns {Promise<RestaurantProfile|null>}
   */
  async findByRestaurantId(restaurant_id) {
    const text = `
      SELECT
        p.*,
        r.name        AS restaurant_name,
        r.owner_name,
        r.email       AS restaurant_email,
        r.phone       AS restaurant_phone,
        r.status      AS restaurant_status
      FROM   restaurant_profiles p
      JOIN   restaurants         r ON r.id = p.restaurant_id
      WHERE  p.restaurant_id = $1
      LIMIT  1
    `;
    const { rows } = await db.query(text, [restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // findById
  // ─────────────────────────────────────────

  /**
   * Return one profile by its own primary key.
   * Used for ownership verification and super_admin access.
   * Pass restaurant_id to scope to a tenant (restaurant role).
   * Pass null for super_admin lookups (no tenant filter).
   *
   * @param {number}      id
   * @param {number|null} restaurant_id
   * @returns {Promise<RestaurantProfile|null>}
   */
  async findById(id, restaurant_id = null) {
    const conditions = [`p.id = $1`];
    const values     = [id];

    if (restaurant_id !== null) {
      conditions.push(`p.restaurant_id = $2`);
      values.push(restaurant_id);
    }

    const text = `
      SELECT
        p.*,
        r.name        AS restaurant_name,
        r.owner_name,
        r.email       AS restaurant_email,
        r.phone       AS restaurant_phone,
        r.status      AS restaurant_status
      FROM   restaurant_profiles p
      JOIN   restaurants         r ON r.id = p.restaurant_id
      WHERE  ${conditions.join(' AND ')}
      LIMIT  1
    `;
    const { rows } = await db.query(text, values);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // findAll  (super_admin use)
  // ─────────────────────────────────────────

  /**
   * Return all restaurant profiles.
   * Used by super_admin to view all profiles.
   * Supports optional filtering by city or is_open.
   *
   * @param {Object}      filters
   * @param {string|null} filters.city
   * @param {boolean|null} filters.is_open
   * @returns {Promise<RestaurantProfile[]>}
   */
  async findAll({ city = null, is_open = null } = {}) {
    const conditions = [];
    const values     = [];
    let   idx        = 1;

    if (city !== null) {
      conditions.push(`p.city ILIKE $${idx}`);
      values.push(`%${city}%`);
      idx++;
    }

    if (is_open !== null) {
      conditions.push(`p.is_open = $${idx}`);
      values.push(is_open);
      idx++;
    }

    const where = conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const text = `
      SELECT
        p.*,
        r.name        AS restaurant_name,
        r.owner_name,
        r.email       AS restaurant_email,
        r.phone       AS restaurant_phone,
        r.status      AS restaurant_status
      FROM   restaurant_profiles p
      JOIN   restaurants         r ON r.id = p.restaurant_id
      ${where}
      ORDER  BY p.created_at DESC
    `;
    const { rows } = await db.query(text, values);
    return rows;
  },

  // ─────────────────────────────────────────
  // update
  // ─────────────────────────────────────────

  /**
   * Partially update a restaurant profile.
   * Only provided fields are changed.
   * restaurant_id guard prevents cross-tenant updates.
   *
   * @param {number} restaurant_id
   * @param {Object} fields
   * @returns {Promise<RestaurantProfile|null>}
   */
  async update(restaurant_id, fields) {
    const allowed = [
      'description_en', 'description_am',
      'business_type',
      'country', 'city', 'address',
      'google_maps_url', 'latitude', 'longitude',
      'website_url',
      'facebook_url', 'instagram_url',
      'tiktok_url', 'telegram_url', 'whatsapp_number',
      'working_hours', 'is_open',
      'primary_color', 'secondary_color', 'theme_settings',
    ];

    const updates = [];
    const values  = [];
    let   idx     = 1;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = $${idx}`);
        values.push(fields[key]);
        idx++;
      }
    }

    if (updates.length === 0) {
      return this.findByRestaurantId(restaurant_id);
    }

    updates.push(`updated_at = NOW()`);
    values.push(restaurant_id);

    const text = `
      UPDATE restaurant_profiles
      SET    ${updates.join(', ')}
      WHERE  restaurant_id = $${idx}
      RETURNING *
    `;
    const { rows } = await db.query(text, values);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // updateLogo
  // ─────────────────────────────────────────

  /**
   * Set the logo_url for a restaurant profile.
   *
   * @param {number} restaurant_id
   * @param {string} logoUrl
   * @returns {Promise<{id: number, logo_url: string}|null>}
   */
  async updateLogo(restaurant_id, logoUrl) {
    const text = `
      UPDATE restaurant_profiles
      SET    logo_url   = $1,
             updated_at = NOW()
      WHERE  restaurant_id = $2
      RETURNING id, logo_url
    `;
    const { rows } = await db.query(text, [logoUrl, restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // updateCoverImage
  // ─────────────────────────────────────────

  /**
   * Set the cover_image_url for a restaurant profile.
   *
   * @param {number} restaurant_id
   * @param {string} coverImageUrl
   * @returns {Promise<{id: number, cover_image_url: string}|null>}
   */
  async updateCoverImage(restaurant_id, coverImageUrl) {
    const text = `
      UPDATE restaurant_profiles
      SET    cover_image_url = $1,
             updated_at      = NOW()
      WHERE  restaurant_id = $2
      RETURNING id, cover_image_url
    `;
    const { rows } = await db.query(text, [coverImageUrl, restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // removeLogo
  // ─────────────────────────────────────────

  /**
   * Set logo_url to NULL.
   *
   * @param {number} restaurant_id
   * @returns {Promise<{id: number}|null>}
   */
  async removeLogo(restaurant_id) {
    const text = `
      UPDATE restaurant_profiles
      SET    logo_url   = NULL,
             updated_at = NOW()
      WHERE  restaurant_id = $1
      RETURNING id
    `;
    const { rows } = await db.query(text, [restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // removeCoverImage
  // ─────────────────────────────────────────

  /**
   * Set cover_image_url to NULL.
   *
   * @param {number} restaurant_id
   * @returns {Promise<{id: number}|null>}
   */
  async removeCoverImage(restaurant_id) {
    const text = `
      UPDATE restaurant_profiles
      SET    cover_image_url = NULL,
             updated_at      = NOW()
      WHERE  restaurant_id = $1
      RETURNING id
    `;
    const { rows } = await db.query(text, [restaurant_id]);
    return rows[0] || null;
  },
};

module.exports = RestaurantProfileModel;