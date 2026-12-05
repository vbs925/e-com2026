-- VOLTIQ (e-com2026) Neon PostgreSQL 16+ Schema (Idempotent)
-- Authoritative source: docs/project-blueprint/04-data-dictionary-and-database-design.md (ENT-001..ENT-011)

DO $$ BEGIN CREATE TYPE product_status AS ENUM ('draft', 'active', 'archived'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE user_role AS ENUM ('customer', 'admin'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE user_status AS ENUM ('active', 'suspended', 'anonymized'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE cart_status AS ENUM ('active', 'converted', 'abandoned'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE order_status AS ENUM (
    'pending_payment',
    'paid',
    'shipped',
    'delivered',
    'cancelled',
    'return_requested',
    'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN CREATE TYPE review_status AS ENUM ('published', 'hidden'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE subscriber_status AS ENUM ('subscribed', 'unsubscribed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE merchant_inquiry_status AS ENUM ('new', 'reviewed', 'contacted', 'archived'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sequence for human-readable VOLTIQ order numbers (VLQ-YYYYMMDD-NNNN)
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- ENT-001: Category
CREATE TABLE IF NOT EXISTS categories (
  id            UUID PRIMARY KEY,
  slug          VARCHAR(64) NOT NULL UNIQUE,
  display_index VARCHAR(8) NOT NULL UNIQUE,
  label         VARCHAR(64) NOT NULL,
  description   VARCHAR(240) NOT NULL,
  image_url     VARCHAR(512) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ENT-002: Product
CREATE TABLE IF NOT EXISTS products (
  id                   UUID PRIMARY KEY,
  category_id          UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  slug                 VARCHAR(120) NOT NULL UNIQUE,
  name                 VARCHAR(160) NOT NULL,
  price_cents          INTEGER NOT NULL CONSTRAINT chk_product_price_positive CHECK (price_cents > 0),
  original_price_cents INTEGER NULL CONSTRAINT chk_product_original_price CHECK (
    original_price_cents IS NULL OR original_price_cents > price_cents
  ),
  stock                INTEGER NOT NULL DEFAULT 0 CONSTRAINT chk_product_stock_nonneg CHECK (stock >= 0),
  rating               NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating >= 0 AND rating <= 5),
  review_count         INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  image_url            VARCHAR(512) NOT NULL,
  specs                JSONB NOT NULL DEFAULT '{}'::jsonb,
  tags                 TEXT[] NOT NULL DEFAULT '{}',
  featured             BOOLEAN NOT NULL DEFAULT FALSE,
  spotlight            BOOLEAN NOT NULL DEFAULT FALSE,
  status               product_status NOT NULL DEFAULT 'draft',
  version              INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_catalog_filter ON products (status, category_id, featured, price_cents);
CREATE INDEX IF NOT EXISTS idx_product_tags_gin ON products USING GIN (tags);

-- ENT-003: User
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY,
  email         VARCHAR(254) NOT NULL,
  display_name  VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NULL,
  role          user_role NOT NULL DEFAULT 'customer',
  status        user_status NOT NULL DEFAULT 'active',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON users (LOWER(email));

-- Auth Sessions (backing HttpOnly voltiq_session cookie, NFR-005)
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash VARCHAR(128) PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       user_role NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions (expires_at);

-- ENT-004: Cart
CREATE TABLE IF NOT EXISTS carts (
  id                 UUID PRIMARY KEY,
  user_id            UUID NULL REFERENCES users(id) ON DELETE CASCADE,
  session_token_hash VARCHAR(128) NULL UNIQUE,
  status             cart_status NOT NULL DEFAULT 'active',
  expires_at         TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_active_user ON carts (user_id) WHERE status = 'active' AND user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_cart_expires ON carts (expires_at) WHERE status = 'active' AND user_id IS NULL;

-- ENT-005: CartItem
CREATE TABLE IF NOT EXISTS cart_items (
  id         UUID PRIMARY KEY,
  cart_id    UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  qty        INTEGER NOT NULL DEFAULT 1 CONSTRAINT chk_cart_item_qty_bounds CHECK (qty >= 1 AND qty <= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, product_id)
);

-- ENT-006: Order
CREATE TABLE IF NOT EXISTS orders (
  id                   UUID PRIMARY KEY,
  order_number         VARCHAR(24) NOT NULL UNIQUE,
  user_id              UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  customer_email       VARCHAR(254) NOT NULL,
  guest_lookup_token   VARCHAR(64) NOT NULL UNIQUE,
  status               order_status NOT NULL DEFAULT 'pending_payment',
  currency             CHAR(3) NOT NULL DEFAULT 'USD',
  subtotal_cents       INTEGER NOT NULL CHECK (subtotal_cents > 0),
  shipping_cents       INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cents >= 0),
  tax_cents            INTEGER NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
  total_cents          INTEGER NOT NULL CONSTRAINT chk_order_total_math CHECK (
    total_cents = subtotal_cents + shipping_cents + tax_cents
  ),
  shipping_address     JSONB NOT NULL,
  payment_provider_ref VARCHAR(128) NULL,
  tracking_number      VARCHAR(120) NULL,
  paid_at              TIMESTAMPTZ NULL,
  delivered_at         TIMESTAMPTZ NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_payment_ref ON orders (payment_provider_ref) WHERE payment_provider_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_user_created ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_status_created ON orders (status, created_at ASC);

-- ENT-007: OrderItem
CREATE TABLE IF NOT EXISTS order_items (
  id                    UUID PRIMARY KEY,
  order_id              UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id            UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name_snapshot VARCHAR(160) NOT NULL,
  unit_price_cents      INTEGER NOT NULL CHECK (unit_price_cents > 0),
  qty                   INTEGER NOT NULL CHECK (qty >= 1),
  line_total_cents      INTEGER NOT NULL CHECK (line_total_cents = unit_price_cents * qty),
  UNIQUE (order_id, product_id)
);

-- Checkout & Webhook Idempotency Ledgers (API-005, API-006, UC-003-A2)
CREATE TABLE IF NOT EXISTS checkout_idempotency (
  idempotency_key VARCHAR(128) PRIMARY KEY,
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_number    VARCHAR(24) NOT NULL,
  checkout_url    TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS processed_webhook_events (
  event_id     VARCHAR(128) PRIMARY KEY,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ENT-008: WishlistItem
CREATE TABLE IF NOT EXISTS wishlist_items (
  id         UUID PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ENT-009: Review
CREATE TABLE IF NOT EXISTS reviews (
  id          UUID PRIMARY KEY,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  author_name VARCHAR(120) NOT NULL,
  order_id    UUID NULL REFERENCES orders(id) ON DELETE SET NULL,
  rating      SMALLINT NOT NULL CONSTRAINT chk_review_rating_range CHECK (rating BETWEEN 1 AND 5),
  quote       TEXT NOT NULL CHECK (char_length(quote) BETWEEN 10 AND 1000),
  status      review_status NOT NULL DEFAULT 'published',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_review_one_per_user_product UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_review_product_published ON reviews (product_id, created_at DESC) WHERE status = 'published';

-- ENT-010: NewsletterSubscriber
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id              UUID PRIMARY KEY,
  email           VARCHAR(254) NOT NULL,
  status          subscriber_status NOT NULL DEFAULT 'subscribed',
  consented_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_newsletter_email_lower ON newsletter_subscribers (LOWER(email));

-- ENT-011: MerchantInquiry
CREATE TABLE IF NOT EXISTS merchant_inquiries (
  id            UUID PRIMARY KEY,
  company_name  VARCHAR(120) NOT NULL,
  contact_email VARCHAR(254) NOT NULL,
  category      VARCHAR(64) NOT NULL,
  message       TEXT NOT NULL CHECK (char_length(message) BETWEEN 20 AND 2000),
  status        merchant_inquiry_status NOT NULL DEFAULT 'new',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
