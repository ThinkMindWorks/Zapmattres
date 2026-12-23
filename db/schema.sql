-- Zapmattress — PostgreSQL schema
--
-- Design choice: products.variants, image_urls, recommended_for, medical_tags,
-- payment_options, faq_block, and orders.items are stored as JSONB/arrays
-- rather than normalized into separate tables.
--
-- Why: these were always small, embedded arrays the application reads/writes
-- as a unit (never joined, filtered, or aggregated across rows in the app's
-- logic) — e.g. "this product's 2 size variants" or "this order's 3 line
-- items". Normalizing them into child tables would add join complexity with
-- no real benefit at this scale, while JSONB still gives Postgres's actual
-- wins over the old flat-file store: atomic writes, concurrent-safe updates,
-- real backups, and the ability to query/filter/index on the scalar columns
-- (status, category, brand, created_at, etc.) with SQL.
--
-- Run this once against a fresh database:
--   psql "$DATABASE_URL" -f db/schema.sql

CREATE TABLE IF NOT EXISTS products (
  product_id              TEXT PRIMARY KEY,
  brand_sku                TEXT,
  product_name             TEXT NOT NULL,
  brand                    TEXT NOT NULL,
  slug                     TEXT NOT NULL UNIQUE,
  series_name               TEXT,
  series_tagline            TEXT,
  category                 TEXT NOT NULL,
  short_description         TEXT NOT NULL DEFAULT '',
  long_description          TEXT NOT NULL DEFAULT '',
  variants                 JSONB NOT NULL DEFAULT '[]',
  warehouse_zone            TEXT NOT NULL DEFAULT 'NCR',
  instant_delivery_eligible BOOLEAN NOT NULL DEFAULT true,
  standard_eta_hours        INTEGER NOT NULL DEFAULT 72,
  pickup_available          BOOLEAN NOT NULL DEFAULT true,
  firmness                  TEXT NOT NULL DEFAULT '',
  material_layers           TEXT NOT NULL DEFAULT '',
  cover_fabric              TEXT,
  warranty_years            INTEGER NOT NULL DEFAULT 0,
  trial_period_days         INTEGER NOT NULL DEFAULT 100,
  recommended_for           JSONB NOT NULL DEFAULT '[]',
  medical_tags              JSONB NOT NULL DEFAULT '[]',
  image_urls                JSONB NOT NULL DEFAULT '[]',
  video_url                 TEXT,
  rating_avg                NUMERIC,
  rating_count              INTEGER,
  meta_title                TEXT,
  meta_description          TEXT,
  faq_block                 JSONB NOT NULL DEFAULT '[]',
  status                    TEXT NOT NULL DEFAULT 'draft'
                             CHECK (status IN ('live', 'draft', 'pause')),
  payment_options            JSONB NOT NULL DEFAULT '["cod"]',
  emi_available              BOOLEAN NOT NULL DEFAULT false,
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products (status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products (slug);

CREATE TABLE IF NOT EXISTS orders (
  order_id          TEXT PRIMARY KEY,
  items              JSONB NOT NULL DEFAULT '[]',
  total_amount        NUMERIC NOT NULL,
  customer_name       TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,
  customer_email      TEXT,           -- required for new orders; NULL on orders placed before it existed
  delivery_address    TEXT NOT NULL,
  pincode             TEXT NOT NULL,
  delivery_location   JSONB,          -- {label, address, lat, lng, place_id, source}; NULL on older orders
  delivery_mode       TEXT NOT NULL DEFAULT 'instant_home'
                       CHECK (delivery_mode IN ('instant_home', 'store_pickup')),
  payment_mode        TEXT NOT NULL DEFAULT 'Cash on Delivery'
                       CHECK (payment_mode IN ('Cash on Delivery', 'Pre-Payment', 'Call to Order')),
  status              TEXT NOT NULL DEFAULT 'Order Accepted'
                       CHECK (status IN (
                         'Order Accepted', 'Packing', 'Shipping', 'In-transit',
                         'Payment Pending', 'Payment Completed', 'Order Delivered'
                       )),
  eta_hours           INTEGER NOT NULL DEFAULT 72,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

-- Upgrade path for databases created before these columns existed (safe to re-run).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_location JSONB;

-- Serviceable delivery areas, managed from /admin → Pincodes. A customer pincode is
-- serviceable when its first 3 digits match an enabled row. Safe to re-run: the
-- starter rows are only inserted if missing, so admin changes are never overwritten.
CREATE TABLE IF NOT EXISTS serviceable_pincodes (
  prefix      TEXT PRIMARY KEY CHECK (prefix ~ '^[1-9][0-9]{2}$'),
  city        TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO serviceable_pincodes (prefix, city) VALUES
  ('110', 'Delhi'), ('122', 'Gurugram'), ('201', 'Noida'), ('400', 'Mumbai'), ('411', 'Pune'),
  ('500', 'Hyderabad'), ('560', 'Bangalore'), ('600', 'Chennai'), ('700', 'Kolkata')
ON CONFLICT (prefix) DO NOTHING;

-- Public holidays, managed from /admin → Pincodes. We deliver every day, except that on
-- an enabled holiday delivery moves to the next day. Safe to re-run.
CREATE TABLE IF NOT EXISTS public_holidays (
  day         TEXT PRIMARY KEY CHECK (day ~ '^\d{4}-\d{2}-\d{2}$'),
  name        TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL DEFAULT true
);

INSERT INTO public_holidays (day, name) VALUES
  ('2027-01-26', 'Republic Day'), ('2027-08-15', 'Independence Day'), ('2027-10-02', 'Gandhi Jayanti')
ON CONFLICT (day) DO NOTHING;

-- Delivery date promised when the order was placed (YYYY-MM-DD).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS promised_date TEXT;
