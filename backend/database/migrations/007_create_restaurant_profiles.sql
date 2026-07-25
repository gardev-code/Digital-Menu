-- =============================================================
-- Digital Menu — Migration 007
-- Create restaurant_profiles table
--
-- Stores public identity, branding, and business
-- information separately from the core restaurants table.
-- One-to-one relationship: each restaurant has one profile.
--
-- Run AFTER init.sql (restaurants table must exist).
-- =============================================================

CREATE TABLE IF NOT EXISTS restaurant_profiles (
  id                SERIAL          PRIMARY KEY,

  -- One-to-one with restaurants — unique enforces the 1:1
  restaurant_id     INTEGER         NOT NULL UNIQUE
                      REFERENCES restaurants(id) ON DELETE CASCADE,

  -- ── Basic Information ─────────────────────────────────────
  -- Multilingual descriptions (following CategoryModel pattern)
  description_en    VARCHAR(2000),
  description_am    VARCHAR(2000),

  business_type     VARCHAR(100),

  -- ── Location ─────────────────────────────────────────────
  country           VARCHAR(100),
  city              VARCHAR(100),
  address           VARCHAR(500),
  google_maps_url   VARCHAR(500),
  latitude          NUMERIC(10, 8),   -- e.g. 9.03452340
  longitude         NUMERIC(11, 8),   -- e.g. 38.74689120

  -- ── Contact ───────────────────────────────────────────────
  website_url       VARCHAR(500),

  -- ── Social Media ──────────────────────────────────────────
  facebook_url      VARCHAR(500),
  instagram_url     VARCHAR(500),
  tiktok_url        VARCHAR(500),
  telegram_url      VARCHAR(500),
  whatsapp_number   VARCHAR(30),

  -- ── Business Settings ─────────────────────────────────────
  -- JSONB allows flexible working hours structure:
  -- { "monday": { "open": "08:00", "close": "22:00" }, ... }
  working_hours     JSONB,
  is_open           BOOLEAN         NOT NULL DEFAULT TRUE,

  -- ── Branding ──────────────────────────────────────────────
  logo_url          VARCHAR(500),
  cover_image_url   VARCHAR(500),
  primary_color     VARCHAR(7),       -- hex e.g. #7C6FF7
  secondary_color   VARCHAR(7),       -- hex e.g. #4ADE80
  -- JSONB for flexible theme settings (font, style, etc.)
  theme_settings    JSONB,

  -- ── System ────────────────────────────────────────────────
  created_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────

-- Primary lookup path: restaurant_id → profile
CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_restaurant_id
  ON restaurant_profiles (restaurant_id);

-- Support filtering by city for future discovery features
CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_city
  ON restaurant_profiles (city)
  WHERE city IS NOT NULL;

-- Support filtering by open status for public pages
CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_is_open
  ON restaurant_profiles (is_open);