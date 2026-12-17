-- ============================================================================
-- ShipMate, Inc. — Cloudflare D1 (SQLite) Database Schema
-- Apply locally:  npx wrangler d1 execute shipmate_db --local --file=./schema.sql
-- Apply remotely: npx wrangler d1 execute shipmate_db --remote --file=./schema.sql
-- ============================================================================

-- 1. Admin & Staff Users Table
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Editor' CHECK (role IN ('Admin', 'Editor', 'Viewer')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  permissions_json TEXT DEFAULT NULL,
  auth_token TEXT DEFAULT NULL,
  token_expires_at TEXT DEFAULT NULL,
  last_login_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_users_auth_token ON admin_users (auth_token);

-- 2. Compliance Library Sample Documents & PDFs Table
CREATE TABLE IF NOT EXISTS library_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'ground',
  meta TEXT NOT NULL,
  image_url TEXT NOT NULL,
  pdf_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_library_forms_category ON library_forms (category);
CREATE INDEX IF NOT EXISTS idx_library_forms_sort_order ON library_forms (sort_order);

-- 3. ShipMate Blog Posts Table
CREATE TABLE IF NOT EXISTS blog_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  published_date TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'regulations',
  category_label TEXT NOT NULL,
  read_time TEXT NOT NULL DEFAULT '4 min read',
  image_url TEXT NOT NULL,
  image_alt TEXT NOT NULL DEFAULT '',
  img_contain INTEGER NOT NULL DEFAULT 0,
  source_url TEXT DEFAULT '',
  excerpt TEXT NOT NULL,
  blocks_json TEXT NOT NULL,
  links_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts (category);

-- 4. Email API Settings Table (single config row id = 1)
CREATE TABLE IF NOT EXISTS email_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  recipient_email TEXT NOT NULL DEFAULT 'steve@shipmate.com',
  provider TEXT NOT NULL DEFAULT 'mailto' CHECK (provider IN ('mailto', 'smtp', 'resend')),
  smtp_host TEXT NOT NULL DEFAULT '',
  smtp_port INTEGER NOT NULL DEFAULT 587,
  smtp_secure INTEGER NOT NULL DEFAULT 0,
  smtp_user TEXT NOT NULL DEFAULT '',
  smtp_pass TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  resend_api_key TEXT NOT NULL DEFAULT '',
  auto_redirect INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5. HazDox, Kit Quote & Contact Inquiries Inbox
CREATE TABLE IF NOT EXISTS hazdox_inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inquiry_type TEXT NOT NULL DEFAULT 'hazdox',
  full_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  transport_modes_json TEXT NOT NULL DEFAULT '[]',
  product_tier TEXT NOT NULL DEFAULT '1-10',
  message TEXT NOT NULL DEFAULT '',
  email_delivery_status TEXT NOT NULL DEFAULT 'Email Redirect Ready',
  email_delivery_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Replied')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_inquiries_type ON hazdox_inquiries (inquiry_type);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON hazdox_inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON hazdox_inquiries (created_at);

-- 6. Forgot-Password 6-Digit OTP Verification Codes
CREATE TABLE IF NOT EXISTS password_reset_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  target_email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  used_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_prc_user ON password_reset_codes (user_id);
CREATE INDEX IF NOT EXISTS idx_prc_expires ON password_reset_codes (expires_at);

-- 7. Uploaded Files Storage (D1 fallback when R2 is not configured)
CREATE TABLE IF NOT EXISTS uploaded_files (
  storage_key TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 8. Custom Categories for Library Forms & Blog Posts
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL CHECK (scope IN ('library', 'blog')),
  slug TEXT NOT NULL,
  label TEXT NOT NULL,
  short_label TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (scope, slug)
);
CREATE INDEX IF NOT EXISTS idx_categories_scope ON categories (scope);

-- 9. Saved Database Backups History
CREATE TABLE IF NOT EXISTS database_backups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL UNIQUE,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  sql_content TEXT NOT NULL,
  counts_json TEXT NOT NULL DEFAULT '{}',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_database_backups_created ON database_backups (created_at);

-- 10. Sample Client List Across Industries
CREATE TABLE IF NOT EXISTS sample_clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sector_id TEXT NOT NULL,
  sector_label TEXT NOT NULL,
  website_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sample_clients_sector ON sample_clients (sector_id);
CREATE INDEX IF NOT EXISTS idx_sample_clients_sort ON sample_clients (sort_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sample_clients_unique ON sample_clients (sector_id, name);

-- 11. Client Industries Table (All Industries filter & management)
CREATE TABLE IF NOT EXISTS client_industries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_client_industries_sort ON client_industries (sort_order);

-- 12. Hazmat Training Courses & Syllabus PDFs (Dangerous Goods Transportation & Safety)
CREATE TABLE IF NOT EXISTS training_courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'dg-transport' CHECK (category IN ('dg-transport', 'safety')),
  badge_label TEXT NOT NULL DEFAULT 'COURSE SYLLABUS PDF',
  pdf_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_training_courses_category ON training_courses (category);
CREATE INDEX IF NOT EXISTS idx_training_courses_sort ON training_courses (sort_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_training_courses_unique ON training_courses (title, category);
