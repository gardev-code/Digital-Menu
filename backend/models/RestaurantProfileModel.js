'use strict';

const db = require('../config/db');

// ─────────────────────────────────────────────
// RestaurantProfileModel
//
// All database operations for restaurant_profiles.
// One-to-one with restaurants.
// Every query is scoped to restaurant_id.
// No HTTP logic — SQL only.
// ─────────────────────────────────────────────

const RestaurantProfileModel = {

  // ─────────────────────────────────────────
  // create
  // ─────────────────────────────────────────

  async create(restaurant_id, fields = {}) {
    const allowed = [
      'description_en','description_am','slogan_en','slogan_am',
      'business_type','website_url','whatsapp_number',
      'facebook_url','instagram_url','tiktok_url','telegram_url',
      'address','city','state_region','country','postal_code',
      'timezone','latitude','longitude','google_maps_url',
      'supported_languages','default_language','currency',
      'working_hours','is_open',
      'theme_id','theme_mode',
      'primary_color','secondary_color','accent_color',
      'background_color','text_color',
    ];

    const cols   = ['restaurant_id'];
    const vals   = [restaurant_id];
    const params = ['$1'];
    let   idx    = 2;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        cols.push(key);
        vals.push(
          (key === 'supported_languages' || key === 'working_hours')
            ? JSON.stringify(fields[key])
            : fields[key]
        );
        params.push(`$${idx}`);
        idx++;
      }
    }

    const text = `
      INSERT INTO restaurant_profiles (${cols.join(', ')})
      VALUES (${params.join(', ')})
      RETURNING *
    `;
    const { rows } = await db.query(text, vals);
    return rows[0];
  },

  // ─────────────────────────────────────────
  // findByRestaurantId
  // ─────────────────────────────────────────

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
  // findAll  (super_admin)
  // ─────────────────────────────────────────

  async findAll({ city = null, country = null } = {}) {
    const conditions = [];
    const values     = [];
    let   idx        = 1;

    if (city !== null) {
      conditions.push(`p.city ILIKE $${idx}`);
      values.push(`%${city}%`); idx++;
    }
    if (country !== null) {
      conditions.push(`p.country ILIKE $${idx}`);
      values.push(`%${country}%`); idx++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const text  = `
      SELECT p.*, r.name AS restaurant_name, r.status AS restaurant_status
      FROM   restaurant_profiles p
      JOIN   restaurants         r ON r.id = p.restaurant_id
      ${where}
      ORDER  BY p.created_at DESC
    `;
    const { rows } = await db.query(text, values);
    return rows;
  },

  // ─────────────────────────────────────────
  // updateProfile
  // ─────────────────────────────────────────

  async updateProfile(restaurant_id, fields) {
    const allowed = [
      'description_en','description_am','slogan_en','slogan_am',
      'business_type','website_url','whatsapp_number',
      'facebook_url','instagram_url','tiktok_url','telegram_url',
      'address','city','state_region','country','postal_code',
      'timezone','latitude','longitude','google_maps_url',
      'supported_languages','default_language','currency',
    ];
    return this._update(restaurant_id, fields, allowed);
  },

  // ─────────────────────────────────────────
  // updateBranding
  // ─────────────────────────────────────────

  async updateBranding(restaurant_id, fields) {
    const allowed = [
      'theme_id','theme_mode',
      'primary_color','secondary_color','accent_color',
      'background_color','text_color',
    ];
    return this._update(restaurant_id, fields, allowed);
  },

  // ─────────────────────────────────────────
  // updateWorkingHours
  // ─────────────────────────────────────────

  async updateWorkingHours(restaurant_id, fields) {
    const allowed = ['working_hours', 'is_open'];
    return this._update(restaurant_id, fields, allowed);
  },

  // ─────────────────────────────────────────
  // updateLogo
  // ─────────────────────────────────────────

  async updateLogo(restaurant_id, logo_url) {
    const text = `
      UPDATE restaurant_profiles
      SET    logo_url = $1, updated_at = NOW()
      WHERE  restaurant_id = $2
      RETURNING id, logo_url
    `;
    const { rows } = await db.query(text, [logo_url, restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // removeLogo
  // ─────────────────────────────────────────

  async removeLogo(restaurant_id) {
    const text = `
      UPDATE restaurant_profiles
      SET    logo_url = NULL, updated_at = NOW()
      WHERE  restaurant_id = $1
      RETURNING id
    `;
    const { rows } = await db.query(text, [restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // updateCover
  // ─────────────────────────────────────────

  async updateCover(restaurant_id, cover_url) {
    const text = `
      UPDATE restaurant_profiles
      SET    cover_url = $1, updated_at = NOW()
      WHERE  restaurant_id = $2
      RETURNING id, cover_url
    `;
    const { rows } = await db.query(text, [cover_url, restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // removeCover
  // ─────────────────────────────────────────

  async removeCover(restaurant_id) {
    const text = `
      UPDATE restaurant_profiles
      SET    cover_url = NULL, updated_at = NOW()
      WHERE  restaurant_id = $1
      RETURNING id
    `;
    const { rows } = await db.query(text, [restaurant_id]);
    return rows[0] || null;
  },

  // ─────────────────────────────────────────
  // _update (internal shared helper)
  // ─────────────────────────────────────────

  async _update(restaurant_id, fields, allowed) {
    const updates = [];
    const values  = [];
    let   idx     = 1;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = $${idx}`);
        values.push(
          (key === 'supported_languages' || key === 'working_hours')
            ? JSON.stringify(fields[key])
            : fields[key]
        );
        idx++;
      }
    }

    if (updates.length === 0) return this.findByRestaurantId(restaurant_id);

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
};

module.exports = RestaurantProfileModel;