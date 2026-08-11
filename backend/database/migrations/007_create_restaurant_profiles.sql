-- =============================================================
-- Digital Menu — Migration 007
-- Create restaurant_profiles table
--
-- Stores extended restaurant information, branding,
-- working hours, and theme settings separately from
-- the core restaurants table (which holds auth credentials
-- and account status).
--
-- One-to-one with restaurants.
-- Run AFTER init.sql.
-- =============================================================

CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE IF NOT EXISTS restaurant_profiles (
  id              SERIAL        PRIMARY KEY,

  -- One-to-one — UNIQUE enforces one profile per restaurant
  restaurant_id   INTEGER       NOT NULL UNIQUE
                    REFERENCES restaurants(id) ON DELETE CASCADE,

  -- ── Basic Information ─────────────────────────────────────
  -- Multilingual (follows CategoryModel pattern)
  description_en  VARCHAR(2000),
  description_am  VARCHAR(2000),
  slogan_en       VARCHAR(300),
  slogan_am       VARCHAR(300),

  business_type   VARCHAR(100),

  -- ── Contact ───────────────────────────────────────────────
  -- Note: phone and email already exist in restaurants table
  -- These are additional/alternative contact fields
  website_url     VARCHAR(500),
  whatsapp_number VARCHAR(30),

  -- ── Social Media ──────────────────────────────────────────
  facebook_url    VARCHAR(500),
  instagram_url   VARCHAR(500),
  tiktok_url      VARCHAR(500),
  telegram_url    VARCHAR(500),

  -- ── Location ─────────────────────────────────────────────
  address         VARCHAR(500),
  city            VARCHAR(100),
  state_region    VARCHAR(100),
  country         VARCHAR(100),
  postal_code     VARCHAR(20),
  timezone        VARCHAR(100)  DEFAULT 'Africa/Addis_Ababa',
  latitude        NUMERIC(10,8),
  longitude       NUMERIC(11,8),
  google_maps_url VARCHAR(500),

  -- ── Language & Currency ───────────────────────────────────
  -- JSONB array: ["en","am"]
  supported_languages JSONB     NOT NULL DEFAULT '["en","am"]',
  default_language    VARCHAR(10) NOT NULL DEFAULT 'en'
                        CHECK (default_language IN ('en','am')),
  currency            VARCHAR(10) NOT NULL DEFAULT 'ETB',

  -- ── Working Hours ─────────────────────────────────────────
  -- JSONB for maximum flexibility and future extensibility.
  -- Structure:
  -- {
  --   "monday":    { "is_open": true,  "open": "08:00", "close": "22:00" },
  --   "tuesday":   { "is_open": true,  "open": "08:00", "close": "22:00" },
  --   "wednesday": { "is_open": true,  "open": "08:00", "close": "22:00" },
  --   "thursday":  { "is_open": true,  "open": "08:00", "close": "22:00" },
  --   "friday":    { "is_open": true,  "open": "08:00", "close": "23:00" },
  --   "saturday":  { "is_open": true,  "open": "09:00", "close": "23:00" },
  --   "sunday":    { "is_open": false, "open": null,    "close": null    }
  -- }
  working_hours   JSONB,
  is_open         BOOLEAN       NOT NULL DEFAULT TRUE,

  -- ── Images ────────────────────────────────────────────────
  logo_url        VARCHAR(500),
  cover_url       VARCHAR(500),

  -- ── Branding & Theme ──────────────────────────────────────
  -- theme_id references a named theme preset:
  -- 'ethiopian-classic' | 'modern-minimal' | 'luxury'
  -- | 'natural' | 'dark-elegant' | 'custom'
  -- When theme_id = 'custom', individual color fields apply.
  -- When theme_id = a preset, colors can be overridden per field.
  theme_id        VARCHAR(50)   NOT NULL DEFAULT 'custom',
  theme_mode      VARCHAR(10)   NOT NULL DEFAULT 'light'
                    CHECK (theme_mode IN ('light','dark')),
  primary_color   VARCHAR(7),   -- hex e.g. #8B4513
  secondary_color VARCHAR(7),
  accent_color    VARCHAR(7),
  background_color VARCHAR(7),
  text_color      VARCHAR(7),

  -- ── System ────────────────────────────────────────────────
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_restaurant_id
  ON restaurant_profiles (restaurant_id);

CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_city
  ON restaurant_profiles (city)
  WHERE city IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_restaurant_profiles_country
  ON restaurant_profiles (country)
  WHERE country IS NOT NULL;