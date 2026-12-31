import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import multer from 'multer';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { REAL_BLOG_POSTS } from '../src/data/blogData.js';
import { SAMPLE_CLIENTS } from '../src/data/shipmateData.js';
import {
  DEFAULT_TRAINING_COURSES,
  DEFAULT_TRAINING_SECTIONS,
  normalizeTrainingCategory,
  normalizeTrainingSectionSlug,
} from '../src/data/trainingData.js';

const DEFAULT_CLIENT_SECTORS = Object.fromEntries(
  SAMPLE_CLIENTS.map((g, idx) => [g.id, { id: g.id, sector: g.sector, order: idx + 1 }])
);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 4000);
const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'shipmate_db',
};

const DEFAULT_ADMIN_USER = process.env.ADMIN_USER || 'admin';
const DEFAULT_ADMIN_PASS = process.env.ADMIN_PASS || 'shipmate2026';

const DEFAULT_LIBRARY_CATEGORIES = [
  ['ground', 'Ground / 49 CFR', 'Ground', 1],
  ['air', 'Air / IATA', 'Air', 2],
  ['ocean', 'Ocean / IMO', 'Ocean', 3],
  ['multimodal', 'Multimodal / DOD', 'Multi', 4],
  ['international', 'International & Customs', 'Intl', 5],
  ['waste', 'Waste Manifests', 'Waste', 6],
];
const DEFAULT_BLOG_CATEGORIES = [
  ['regulations', 'Regulations', 'Regulations', 1],
  ['accident-history', 'Accident History', 'Accident', 2],
  ['e-learning', 'E-Learning', 'E-Learning', 3],
  ['covid-19', 'Covid-19', 'Covid-19', 4],
  ['company-values', 'Company Values', 'Values', 5],
];
const VALID_BLOG_CATEGORIES = Object.fromEntries(DEFAULT_BLOG_CATEGORIES.map(([slug, label]) => [slug, label]));

function normalizeCategorySlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function prettifyCategorySlug(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function mapCategory(row) {
  return {
    id: row.id,
    scope: row.scope,
    value: row.slug,
    slug: row.slug,
    label: row.label,
    short: row.short_label || row.label.slice(0, 12),
    short_label: row.short_label || row.label.slice(0, 12),
    sort_order: row.sort_order ?? 0,
    created_at: row.created_at,
  };
}

async function resolveBlogCategoryLabel(db, slug, providedLabel = '') {
  if (providedLabel && String(providedLabel).trim()) return String(providedLabel).trim();
  const [[row]] = await db.query(
    "SELECT label FROM categories WHERE scope = 'blog' AND slug = ? LIMIT 1",
    [slug]
  );
  return row?.label || VALID_BLOG_CATEGORIES[slug] || prettifyCategorySlug(slug) || 'General';
}
const VALID_ROLES = new Set(['Admin', 'Editor', 'Viewer']);
const VALID_STATUSES = new Set(['Active', 'Inactive']);
const VALID_INQUIRY_STATUSES = new Set(['New', 'Reviewed', 'Replied']);
const VALID_EMAIL_PROVIDERS = new Set(['mailto', 'smtp', 'resend']);
const DEFAULT_RECIPIENT_EMAIL = process.env.HAZDOX_RECIPIENT_EMAIL || 'steve@shipmate.com';

function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return base || `post-${Date.now()}`;
}

const TRUSTED_IFRAME_SRC = /^https:\/\/(www\.youtube\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)[a-zA-Z0-9_\-?&=/%.]+$/i;

function sanitizeHtml(raw) {
  return String(raw || '')
    .replace(/<\s*(script|style|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*iframe\b([^>]*)>[\s\S]*?<\s*\/\s*iframe\s*>/gi, (match, attrs) => {
      const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
      const src = srcMatch ? (srcMatch[1] || srcMatch[2] || '').trim() : '';
      return TRUSTED_IFRAME_SRC.test(src) ? match : '';
    })
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
}

function escapeHtmlBasic(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function textToBlocks(rawText) {
  const str = String(rawText || '').trim();
  if (!str) return [];
  if (/<[a-z][\s\S]*>/i.test(str)) {
    return [{ type: 'html', html: sanitizeHtml(str) }];
  }
  return str
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      if (chunk.startsWith('## ')) return { type: 'h4', text: chunk.slice(3).trim() };
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 1 && lines.every((l) => l.startsWith('- '))) {
        return { type: 'ul', items: lines.map((l) => l.slice(2).trim()) };
      }
      return { type: 'p', text: chunk };
    });
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function blocksToHtml(blocks) {
  if (!Array.isArray(blocks)) return '';
  return blocks
    .map((b) => {
      if (b.type === 'html') return b.html || '';
      if (b.type === 'h4') return `<h2>${escapeHtmlBasic(b.text)}</h2>`;
      if (b.type === 'ul') {
        const lis = (b.items || []).map((i) => `<li>${escapeHtmlBasic(i)}</li>`).join('');
        return `<ul>${lis}</ul>`;
      }
      if (b.type === 'img' && b.src) {
        const alt = escapeHtmlAttr(b.alt || '');
        const src = escapeHtmlAttr(b.src);
        const styleAttr = b.maxWidth ? ` style="max-width: ${escapeHtmlAttr(b.maxWidth)};"` : '';
        return `<p><img class="rte-img rte-img-center" src="${src}" alt="${alt}"${styleAttr} /></p>`;
      }
      if (b.type === 'p' || b.type === 'meta') return `<p>${escapeHtmlBasic(b.text)}</p>`;
      return '';
    })
    .filter(Boolean)
    .join('');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

const TOKEN_TTL_SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours when Remember Me is unchecked
const TOKEN_TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 days when Remember Me is checked

function generateAuthToken() {
  return crypto.randomBytes(32).toString('hex');
}

function extractAuthToken(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^bearer\s+/i, '').trim();
  }
  const customHeader = String(req.headers['x-auth-token'] || '').trim();
  if (customHeader) return customHeader;
  const bodyToken = String(req.body?.token || '').trim();
  return bodyToken || '';
}

async function requireAdminAuth(req, res, next) {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
    }
    const db = await getPool();
    const [[user]] = await db.query('SELECT * FROM admin_users WHERE auth_token = ? LIMIT 1', [token]);
    if (!user) {
      return res.status(401).json({ ok: false, error: 'Invalid or expired session token. Please sign in again.' });
    }
    if (user.status !== 'Active') {
      await db.query('UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE id = ?', [user.id]);
      return res.status(403).json({ ok: false, error: 'This user account is currently Inactive.' });
    }
    if (user.token_expires_at && new Date(user.token_expires_at).getTime() <= Date.now()) {
      await db.query('UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE id = ?', [user.id]);
      return res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
    }
    req.adminUser = user;
    req.authToken = token;
    return next();
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

function requireAdminRole(req, res, next) {
  if (req.adminUser?.role !== 'Admin') {
    return res.status(403).json({ ok: false, error: 'Only Admin users can perform this action.' });
  }
  return next();
}

function defaultPermissionsForRole(role) {
  if (role === 'Admin') return { create: true, edit: true, delete: true };
  if (role === 'Editor') return { create: true, edit: true, delete: false };
  return { create: false, edit: false, delete: false };
}

function normalizePermissions(role, raw) {
  if (role === 'Admin') return { create: true, edit: true, delete: true };
  if (raw && typeof raw === 'object') {
    return {
      create: Boolean(raw.create),
      edit: Boolean(raw.edit),
      delete: Boolean(raw.delete),
    };
  }
  return defaultPermissionsForRole(role);
}

function resolveUserPermissions(user) {
  if (!user) return { create: false, edit: false, delete: false };
  if (user.role === 'Admin') return { create: true, edit: true, delete: true };
  if (user.permissions_json) {
    try {
      return normalizePermissions(user.role, JSON.parse(user.permissions_json));
    } catch {
      // fall through
    }
  }
  return defaultPermissionsForRole(user.role);
}

function requirePermission(action) {
  return (req, res, next) => {
    const perms = resolveUserPermissions(req.adminUser);
    if (!perms[action]) {
      return res.status(403).json({ ok: false, error: `You do not have "${action}" permission.` });
    }
    return next();
  };
}

const SEED_FORMS = [
  ['Ground Bill of Lading', 'ground', 'U.S. DOT 49 CFR Surface', 'https://www.shipmate.com/wp-content/uploads/2020/11/0001-2-scaled.jpg', 'https://www.shipmate.com/forms/dgd_gnd.pdf', 1],
  ['Straight Bill of Lading', 'ground', 'Domestic Highway Freight', 'https://www.shipmate.com/wp-content/uploads/2020/11/straight_bol1024_1.jpg', 'https://www.shipmate.com/forms/straight_bol.pdf', 2],
  ['Dangerous Goods Declaration (Air)', 'air', 'IATA / ICAO Air Cargo', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_air1024_1-1.jpg', 'https://www.shipmate.com/forms/dgd_air.pdf', 3],
  ['Air Waybill', 'air', 'International Air Transport', 'https://www.shipmate.com/wp-content/uploads/2020/11/air_waybill1024_1-1.jpg', 'https://www.shipmate.com/forms/air_waybill.pdf', 4],
  ['Notification to Captain (NOTOC)', 'air', 'Flight Crew DG Notification', 'https://www.shipmate.com/wp-content/uploads/2020/11/notoc1024_1.jpg', 'https://www.shipmate.com/forms/notoc.pdf', 5],
  ['IMO Dangerous Goods Declaration', 'ocean', 'IMDG Code Maritime', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_ocn1024_1.jpg', 'https://www.shipmate.com/forms/dgd_ocn.pdf', 6],
  ['Multimodal Dangerous Goods Declaration', 'multimodal', 'Combined Surface / Ocean', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_multi1024_1.jpg', 'https://www.shipmate.com/forms/dgd_multi.pdf', 7],
  ['DOD Multimodal Dangerous Goods Declaration (DD-2890)', 'multimodal', 'U.S. Dept. of Defense', 'https://www.shipmate.com/wp-content/uploads/2020/11/DD28901024_1-1.jpg', 'https://www.shipmate.com/forms/DD2890.pdf', 8],
  ['Transport of Dangerous Goods Declaration (Canada TDGR)', 'international', 'Transport Canada TDGR', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_canada1024_1.jpg', 'https://www.shipmate.com/forms/dgd_canada.pdf', 9],
  ['Dangerous Goods Declaration (Mexico SCT NOM)', 'international', 'Mexico SCT Regulations', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_mexico1024_1.jpg', 'https://www.shipmate.com/forms/dgd_mexico.pdf', 10],
  ['ADR Dangerous Goods Declaration', 'international', 'EU ADR Road Transport', 'https://www.shipmate.com/wp-content/uploads/2020/11/dgd_adr1024_1-1.jpg', 'https://www.shipmate.com/forms/dgd_adr.pdf', 11],
  ['Shipper’s Letter of Instruction', 'international', 'Export / Forwarder Instruction', 'https://www.shipmate.com/wp-content/uploads/2020/11/SLI1024_1.jpg', 'https://www.shipmate.com/forms/SLI.pdf', 12],
  ['Canada Customs Invoice', 'international', 'Cross-Border Customs', 'https://www.shipmate.com/wp-content/uploads/2020/11/cci1024_1-1.jpg', 'https://www.shipmate.com/forms/cci.pdf', 13],
  ['NAFTA Certificate of Origin', 'international', 'North American Trade', 'https://www.shipmate.com/wp-content/uploads/2020/11/nafta1024_1.jpg', 'https://www.shipmate.com/forms/nafta.pdf', 14],
  ['Uniform Hazardous Waste Manifest', 'waste', 'U.S. EPA RCRA Waste', 'https://www.shipmate.com/wp-content/uploads/2020/11/uhwm1024_1.jpg', 'https://www.shipmate.com/forms/uhwm.pdf', 15],
  ['Non-Hazardous Waste Manifest', 'waste', 'Industrial Waste Tracking', 'https://www.shipmate.com/wp-content/uploads/2020/11/non_haz_manifest1024_1.jpg', 'https://www.shipmate.com/forms/non_haz_manifest.pdf', 16],
];

// Upload directories
const UPLOADS_ROOT = path.join(__dirname, 'uploads');
const IMG_DIR = path.join(UPLOADS_ROOT, 'images');
const PDF_DIR = path.join(UPLOADS_ROOT, 'pdfs');
const VID_DIR = path.join(UPLOADS_ROOT, 'videos');
fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(PDF_DIR, { recursive: true });
fs.mkdirSync(VID_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'pdfFile') cb(null, PDF_DIR);
    else if (file.fieldname === 'videoFile') cb(null, VID_DIR);
    else cb(null, IMG_DIR);
  },
  filename: (req, file, cb) => {
    const fallbackExt = file.fieldname === 'pdfFile' ? '.pdf' : file.fieldname === 'videoFile' ? '.mp4' : '.jpg';
    const ext = path.extname(file.originalname).toLowerCase() || fallbackExt;
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 48);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
});

const videoUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
});

let pool = null;

async function initDatabase() {
  const bootstrap = await mysql.createConnection({
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
  });

  await bootstrap.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrap.end();

  pool = mysql.createPool({
    ...DB_CONFIG,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      full_name VARCHAR(120) NOT NULL,
      username VARCHAR(64) NOT NULL,
      email VARCHAR(160) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('Admin','Editor','Viewer') NOT NULL DEFAULT 'Editor',
      status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
      auth_token VARCHAR(255) NULL DEFAULT NULL,
      token_expires_at TIMESTAMP NULL DEFAULT NULL,
      last_login_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_username (username),
      UNIQUE KEY uniq_email (email),
      KEY idx_auth_token (auth_token)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Auto-migrate existing admin_users table to include auth_token & token_expires_at
  const [tokenCol] = await pool.query("SHOW COLUMNS FROM admin_users LIKE 'auth_token'");
  if (tokenCol.length === 0) {
    await pool.query(
      'ALTER TABLE admin_users ADD COLUMN auth_token VARCHAR(255) NULL DEFAULT NULL AFTER status, ADD KEY idx_auth_token (auth_token)'
    );
  }
  const [expiresCol] = await pool.query("SHOW COLUMNS FROM admin_users LIKE 'token_expires_at'");
  if (expiresCol.length === 0) {
    await pool.query(
      'ALTER TABLE admin_users ADD COLUMN token_expires_at TIMESTAMP NULL DEFAULT NULL AFTER auth_token'
    );
  }
  const [permsCol] = await pool.query("SHOW COLUMNS FROM admin_users LIKE 'permissions_json'");
  if (permsCol.length === 0) {
    await pool.query(
      'ALTER TABLE admin_users ADD COLUMN permissions_json TEXT NULL DEFAULT NULL AFTER status'
    );
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS library_forms (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'ground',
      meta VARCHAR(255) NOT NULL,
      image_url TEXT NOT NULL,
      pdf_url TEXT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_category (category),
      KEY idx_sort_order (sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(180) NOT NULL,
      title VARCHAR(255) NOT NULL,
      published_date VARCHAR(80) NOT NULL,
      author VARCHAR(100) NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'regulations',
      category_label VARCHAR(80) NOT NULL,
      read_time VARCHAR(40) NOT NULL DEFAULT '4 min read',
      image_url TEXT NOT NULL,
      image_alt VARCHAR(255) NOT NULL DEFAULT '',
      img_contain TINYINT(1) NOT NULL DEFAULT 0,
      source_url TEXT,
      excerpt TEXT NOT NULL,
      blocks_json LONGTEXT NOT NULL,
      links_json TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_slug (slug),
      KEY idx_blog_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS email_settings (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      recipient_email VARCHAR(160) NOT NULL DEFAULT 'steve@shipmate.com',
      provider ENUM('mailto','smtp','resend') NOT NULL DEFAULT 'mailto',
      smtp_host VARCHAR(180) NOT NULL DEFAULT '',
      smtp_port INT NOT NULL DEFAULT 587,
      smtp_secure TINYINT(1) NOT NULL DEFAULT 0,
      smtp_user VARCHAR(180) NOT NULL DEFAULT '',
      smtp_pass VARCHAR(255) NOT NULL DEFAULT '',
      from_email VARCHAR(180) NOT NULL DEFAULT '',
      resend_api_key VARCHAR(255) NOT NULL DEFAULT '',
      auto_redirect TINYINT(1) NOT NULL DEFAULT 1,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS hazdox_inquiries (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      inquiry_type VARCHAR(32) NOT NULL DEFAULT 'hazdox',
      full_name VARCHAR(160) NOT NULL,
      sender_email VARCHAR(180) NOT NULL,
      recipient_email VARCHAR(180) NOT NULL,
      subject VARCHAR(255) NOT NULL,
      transport_modes_json TEXT NOT NULL,
      product_tier VARCHAR(160) NOT NULL DEFAULT '1-10',
      message TEXT NOT NULL,
      email_delivery_status VARCHAR(60) NOT NULL DEFAULT 'Email Redirect Ready',
      email_delivery_note VARCHAR(255) NOT NULL DEFAULT '',
      status ENUM('New','Reviewed','Replied') NOT NULL DEFAULT 'New',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_inquiry_type (inquiry_type),
      KEY idx_inquiry_status (status),
      KEY idx_inquiry_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Auto-migrate existing hazdox_inquiries table to support Kit Order & Quote Requests
  const [typeCol] = await pool.query("SHOW COLUMNS FROM hazdox_inquiries LIKE 'inquiry_type'");
  if (typeCol.length === 0) {
    await pool.query(
      "ALTER TABLE hazdox_inquiries ADD COLUMN inquiry_type VARCHAR(32) NOT NULL DEFAULT 'hazdox' AFTER id, ADD KEY idx_inquiry_type (inquiry_type)"
    );
  }
  await pool.query("ALTER TABLE hazdox_inquiries MODIFY COLUMN product_tier VARCHAR(160) NOT NULL DEFAULT '1-10'");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_codes (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      target_email VARCHAR(180) NOT NULL,
      code_hash VARCHAR(255) NOT NULL,
      attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_prc_user (user_id),
      KEY idx_prc_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS database_backups (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      filename VARCHAR(180) NOT NULL,
      size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
      sql_content LONGTEXT NOT NULL,
      counts_json TEXT NOT NULL,
      created_by VARCHAR(120) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_backup_filename (filename),
      KEY idx_backup_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS client_industries (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(80) NOT NULL,
      label VARCHAR(160) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_client_industry_slug (slug),
      KEY idx_client_industry_sort (sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [[{ industryCount }]] = await pool.query('SELECT COUNT(*) AS industryCount FROM client_industries');
  if (industryCount === 0 && Array.isArray(SAMPLE_CLIENTS) && SAMPLE_CLIENTS.length > 0) {
    const seedIndRows = SAMPLE_CLIENTS.map((g, idx) => [g.id, g.sector, idx + 1]);
    await pool.query('INSERT IGNORE INTO client_industries (slug, label, sort_order) VALUES ?', [seedIndRows]);
    console.log(`Seeded ${seedIndRows.length} client industries into ${DB_CONFIG.database}.client_industries`);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sample_clients (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(180) NOT NULL,
      sector_id VARCHAR(80) NOT NULL,
      sector_label VARCHAR(160) NOT NULL,
      website_url TEXT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_sample_client_sector_name (sector_id, name),
      KEY idx_sample_clients_sector (sector_id),
      KEY idx_sample_clients_sort (sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [[{ clientCount }]] = await pool.query('SELECT COUNT(*) AS clientCount FROM sample_clients');
  if (clientCount === 0 && Array.isArray(SAMPLE_CLIENTS) && SAMPLE_CLIENTS.length > 0) {
    const seedClientRows = [];
    let sortOrder = 1;
    for (const group of SAMPLE_CLIENTS) {
      for (const [clientName, clientUrl] of group.clients || []) {
        seedClientRows.push([clientName, group.id, group.sector, clientUrl || '', sortOrder++]);
      }
    }
    if (seedClientRows.length > 0) {
      await pool.query(
        'INSERT IGNORE INTO sample_clients (name, sector_id, sector_label, website_url, sort_order) VALUES ?',
        [seedClientRows]
      );
      console.log(`Seeded ${seedClientRows.length} sample clients into ${DB_CONFIG.database}.sample_clients`);
    }
  }

  // Ensure training_sections table exists & seed default sections if empty
  await pool.query(`
    CREATE TABLE IF NOT EXISTS training_sections (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(64) NOT NULL,
      label VARCHAR(160) NOT NULL,
      eyebrow VARCHAR(255) NOT NULL DEFAULT '',
      description TEXT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_training_sections_slug (slug),
      KEY idx_training_sections_sort (sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [[{ trainingSectionCount }]] = await pool.query('SELECT COUNT(*) AS trainingSectionCount FROM training_sections');
  if (trainingSectionCount === 0 && Array.isArray(DEFAULT_TRAINING_SECTIONS) && DEFAULT_TRAINING_SECTIONS.length > 0) {
    const seedSectionRows = DEFAULT_TRAINING_SECTIONS.map((s, idx) => [
      s.slug,
      s.label,
      s.eyebrow || '',
      s.description || '',
      Number(s.sort_order || idx + 1),
    ]);
    await pool.query(
      'INSERT IGNORE INTO training_sections (slug, label, eyebrow, description, sort_order) VALUES ?',
      [seedSectionRows]
    );
    console.log(`Seeded ${seedSectionRows.length} training sections into ${DB_CONFIG.database}.training_sections`);
  }

  // Ensure training_courses table exists & seed default 16 ShipMate course syllabi if empty
  await pool.query(`
    CREATE TABLE IF NOT EXISTS training_courses (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(64) NOT NULL DEFAULT 'dg-transport',
      badge_label VARCHAR(120) NOT NULL DEFAULT 'COURSE SYLLABUS PDF',
      pdf_url VARCHAR(500) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_training_courses_category (category),
      KEY idx_training_courses_sort (sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [[{ trainingCount }]] = await pool.query('SELECT COUNT(*) AS trainingCount FROM training_courses');
  if (trainingCount === 0 && Array.isArray(DEFAULT_TRAINING_COURSES) && DEFAULT_TRAINING_COURSES.length > 0) {
    const seedCourseRows = DEFAULT_TRAINING_COURSES.map((c, idx) => [
      c.title,
      normalizeTrainingCategory(c.category),
      c.badge_label || 'COURSE SYLLABUS PDF',
      c.pdf_url,
      Number(c.sort_order || idx + 1),
    ]);
    await pool.query(
      'INSERT INTO training_courses (title, category, badge_label, pdf_url, sort_order) VALUES ?',
      [seedCourseRows]
    );
    console.log(`Seeded ${seedCourseRows.length} training courses into ${DB_CONFIG.database}.training_courses`);
  }

  // Seed default email settings row if missing
  await pool.query(
    `INSERT IGNORE INTO email_settings
     (id, recipient_email, provider, smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass, from_email, resend_api_key, auto_redirect)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      DEFAULT_RECIPIENT_EMAIL,
      process.env.RESEND_API_KEY ? 'resend' : process.env.SMTP_HOST ? 'smtp' : 'mailto',
      process.env.SMTP_HOST || '',
      Number(process.env.SMTP_PORT || 587),
      process.env.SMTP_SECURE === 'true' ? 1 : 0,
      process.env.SMTP_USER || '',
      process.env.SMTP_PASS || '',
      process.env.SMTP_FROM || process.env.SMTP_USER || DEFAULT_RECIPIENT_EMAIL,
      process.env.RESEND_API_KEY || '',
    ]
  );

  // Seed default users if empty
  const [[{ userCount }]] = await pool.query('SELECT COUNT(*) AS userCount FROM admin_users');
  if (userCount === 0) {
    const seedUsers = [
      ['Steven C. Hunt', DEFAULT_ADMIN_USER, 'steve@shipmate.com', hashPassword(DEFAULT_ADMIN_PASS), 'Admin', 'Active'],
      ['Kris M. Hunt', 'kris', 'kris@shipmate.com', hashPassword('shipmate2026'), 'Admin', 'Active'],
      ['Pamela C. Postuma', 'pamela', 'pamela@shipmate.com', hashPassword('shipmate2026'), 'Editor', 'Active'],
      ['Christian Hunt', 'christian', 'christian@shipmate.com', hashPassword('shipmate2026'), 'Editor', 'Active'],
    ];
    await pool.query(
      'INSERT INTO admin_users (full_name, username, email, password_hash, role, status) VALUES ?',
      [seedUsers]
    );
    console.log(`Seeded ${seedUsers.length} users into ${DB_CONFIG.database}.admin_users`);
  }

  // Seed default 16 library forms if empty
  const [[{ formCount }]] = await pool.query('SELECT COUNT(*) AS formCount FROM library_forms');
  if (formCount === 0) {
    await pool.query(
      'INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES ?',
      [SEED_FORMS]
    );
    console.log(`Seeded ${SEED_FORMS.length} real ShipMate sample forms into ${DB_CONFIG.database}.library_forms`);
  }

  // Seed default 9 blog posts from src/data/blogData.js if empty
  const [[{ blogCount }]] = await pool.query('SELECT COUNT(*) AS blogCount FROM blog_posts');
  if (blogCount === 0 && Array.isArray(REAL_BLOG_POSTS) && REAL_BLOG_POSTS.length > 0) {
    const blogRows = REAL_BLOG_POSTS.map((p) => [
      p.id,
      p.title,
      p.date,
      p.author,
      VALID_BLOG_CATEGORIES[p.category] ? p.category : 'regulations',
      p.categoryLabel || VALID_BLOG_CATEGORIES[p.category] || 'Regulations',
      p.readTime || '4 min read',
      p.img,
      p.imgAlt || p.title,
      p.imgContain ? 1 : 0,
      p.sourceUrl || '',
      p.excerpt,
      JSON.stringify(p.blocks || []),
      JSON.stringify(p.links || []),
    ]);
    await pool.query(
      `INSERT INTO blog_posts
       (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
       VALUES ?`,
      [blogRows]
    );
    console.log(`Seeded ${blogRows.length} real ShipMate blog posts into ${DB_CONFIG.database}.blog_posts`);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      scope ENUM('library','blog') NOT NULL,
      slug VARCHAR(80) NOT NULL,
      label VARCHAR(120) NOT NULL,
      short_label VARCHAR(40) NOT NULL DEFAULT '',
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_scope_slug (scope, slug),
      KEY idx_cat_scope (scope)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Migrate existing ENUM category columns to VARCHAR(80) so custom categories are supported
  try {
    await pool.query("ALTER TABLE library_forms MODIFY COLUMN category VARCHAR(80) NOT NULL DEFAULT 'ground'");
  } catch {
    // ignore if already migrated
  }
  try {
    await pool.query("ALTER TABLE blog_posts MODIFY COLUMN category VARCHAR(80) NOT NULL DEFAULT 'regulations'");
  } catch {
    // ignore if already migrated
  }

  const [[{ catCount }]] = await pool.query('SELECT COUNT(*) AS catCount FROM categories');
  if (catCount === 0) {
    const seedCats = [
      ...DEFAULT_LIBRARY_CATEGORIES.map(([slug, label, shortLabel, order]) => ['library', slug, label, shortLabel, order]),
      ...DEFAULT_BLOG_CATEGORIES.map(([slug, label, shortLabel, order]) => ['blog', slug, label, shortLabel, order]),
    ];
    await pool.query(
      'INSERT IGNORE INTO categories (scope, slug, label, short_label, sort_order) VALUES ?',
      [seedCats]
    );
  }

  // Keep MySQL AUTO_INCREMENT aligned to MAX(id) + 1 on startup
  await syncAutoIncrement(pool, 'admin_users');
  await syncAutoIncrement(pool, 'categories');
  await syncAutoIncrement(pool, 'library_forms');
  await syncAutoIncrement(pool, 'blog_posts');
  await syncAutoIncrement(pool, 'hazdox_inquiries');
}

async function getPool() {
  if (!pool) await initDatabase();
  return pool;
}

function mapForm(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    meta: row.meta,
    src: row.image_url,
    image_url: row.image_url,
    pdf: row.pdf_url,
    pdf_url: row.pdf_url,
    sort_order: row.sort_order,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapUser(row) {
  const hasActiveSession = Boolean(
    row.auth_token &&
      (!row.token_expires_at || new Date(row.token_expires_at).getTime() > Date.now())
  );
  return {
    id: row.id,
    full_name: row.full_name,
    username: row.username,
    email: row.email,
    role: row.role,
    status: row.status,
    permissions: resolveUserPermissions(row),
    has_active_session: hasActiveSession,
    token_expires_at: row.token_expires_at || null,
    last_login_at: row.last_login_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapBlogPost(row) {
  let blocks = [];
  let links = [];
  try { blocks = JSON.parse(row.blocks_json || '[]'); } catch { blocks = []; }
  try { links = JSON.parse(row.links_json || '[]'); } catch { links = []; }
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    date: row.published_date,
    published_date: row.published_date,
    author: row.author,
    category: row.category,
    categoryLabel: row.category_label,
    readTime: row.read_time,
    img: row.image_url,
    image_url: row.image_url,
    imgAlt: row.image_alt || row.title,
    imgContain: Boolean(row.img_contain),
    sourceUrl: row.source_url || '',
    excerpt: row.excerpt,
    blocks,
    links,
    content_text: blocksToHtml(blocks),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function buildInquiryEmailData({ inquiryType = 'hazdox', recipient, fullName, senderEmail, modes, productTier, message, inquiryId }) {
  const isKit = inquiryType === 'kit';
  const isContact = inquiryType === 'contact';
  const modeList = Array.isArray(modes) && modes.length > 0 ? modes.join(', ') : 'Not specified';
  const subject = isKit
    ? `Kit Order & Quote Request${inquiryId ? ` #${inquiryId}` : ''} — ${fullName} (${productTier})`
    : isContact
      ? `Contact Message${inquiryId ? ` #${inquiryId}` : ''} — ${fullName} (${productTier})`
      : `HazDox™ Inquiry${inquiryId ? ` #${inquiryId}` : ''} — ${fullName} (${productTier} Products)`;

  const bodyLines = isKit
    ? [
        'Hello ShipMate Automotive Kit Team,',
        '',
        'A new Automotive Return Kit Order & Quote Request was submitted on the ShipMate website:',
        '',
        `Contact Name: ${fullName}`,
        `Email: ${senderEmail}`,
        `Automotive System / Part Category: ${productTier}`,
        '',
        'Estimated Kit Quantity & Notes:',
        message || '(No additional notes provided)',
      ]
    : isContact
      ? [
          'Hello ShipMate Compliance Team,',
          '',
          'A new Contact Message was submitted on the ShipMate website:',
          '',
          `Name: ${fullName}`,
          `Email: ${senderEmail}`,
          `Topic: ${productTier}`,
          '',
          'Message:',
          message || '(No message provided)',
        ]
      : [
          'Hello ShipMate Compliance Team,',
          '',
          'A new HazDox™ Inquiry was submitted on the ShipMate website:',
          '',
          `Full Name: ${fullName}`,
          `Work Email: ${senderEmail}`,
          `Modes of Transport & Carriers: ${modeList}`,
          `Approximate Hazardous Products: ${productTier} Products`,
          '',
          'Project Details / Message:',
          message || '(No additional message provided)',
        ];

  const body = bodyLines.join('\n');
  const mailtoUrl = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailThreadUrl = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(`"${subject}"`)}`;
  const replySubject = `Re: ${subject}`;
  const replyBody = isKit
    ? `Hi ${fullName},\n\nThank you for your Automotive Return Kit order & quote request for ${productTier}.\n\nBest regards,\nShipMate, Inc. Compliance Team\n+1 (310) 370-3600`
    : isContact
      ? `Hi ${fullName},\n\nThank you for contacting ShipMate, Inc. regarding ${productTier}.\n\nBest regards,\nShipMate, Inc. Compliance Team\n+1 (310) 370-3600`
      : `Hi ${fullName},\n\nThank you for your HazDox™ inquiry regarding ${productTier} hazardous products (${modeList}).\n\nBest regards,\nShipMate, Inc. Compliance Team\n+1 (310) 370-3600`;
  const replyMailtoUrl = `mailto:${encodeURIComponent(senderEmail)}?subject=${encodeURIComponent(replySubject)}&body=${encodeURIComponent(replyBody)}`;
  const replyGmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(senderEmail)}&su=${encodeURIComponent(replySubject)}&body=${encodeURIComponent(replyBody)}`;

  return { subject, body, mailtoUrl, gmailUrl, gmailThreadUrl, replyMailtoUrl, replyGmailUrl };
}

function mapInquiry(row) {
  let modes = [];
  try { modes = JSON.parse(row.transport_modes_json || '[]'); } catch { modes = []; }
  const inquiryType = row.inquiry_type === 'kit' ? 'kit' : row.inquiry_type === 'contact' ? 'contact' : 'hazdox';
  const links = buildInquiryEmailData({
    inquiryType,
    recipient: row.recipient_email,
    fullName: row.full_name,
    senderEmail: row.sender_email,
    modes,
    productTier: row.product_tier,
    message: row.message,
    inquiryId: row.id,
  });
  return {
    id: row.id,
    inquiry_type: inquiryType,
    full_name: row.full_name,
    sender_email: row.sender_email,
    recipient_email: row.recipient_email,
    subject: row.subject || links.subject,
    transport_modes: modes,
    product_tier: row.product_tier,
    message: row.message,
    email_delivery_status: row.email_delivery_status,
    email_delivery_note: row.email_delivery_note || '',
    status: row.status,
    mailto_url: links.mailtoUrl,
    gmail_url: links.gmailUrl,
    gmail_thread_url: links.gmailThreadUrl,
    reply_mailto_url: links.replyMailtoUrl,
    reply_gmail_url: links.replyGmailUrl,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function getEmailSettings(db) {
  const [[row]] = await db.query('SELECT * FROM email_settings WHERE id = 1 LIMIT 1');
  if (row) {
    return {
      recipient_email: row.recipient_email || DEFAULT_RECIPIENT_EMAIL,
      provider: VALID_EMAIL_PROVIDERS.has(row.provider) ? row.provider : 'mailto',
      smtp_host: row.smtp_host || '',
      smtp_port: Number(row.smtp_port || 587),
      smtp_secure: Boolean(row.smtp_secure),
      smtp_user: row.smtp_user || '',
      smtp_pass: row.smtp_pass || '',
      from_email: row.from_email || row.smtp_user || DEFAULT_RECIPIENT_EMAIL,
      resend_api_key: row.resend_api_key || '',
      auto_redirect: Boolean(row.auto_redirect),
      updated_at: row.updated_at || null,
    };
  }
  return {
    recipient_email: DEFAULT_RECIPIENT_EMAIL,
    provider: 'mailto',
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_pass: '',
    from_email: DEFAULT_RECIPIENT_EMAIL,
    resend_api_key: '',
    auto_redirect: true,
    updated_at: null,
  };
}

async function dispatchRealEmail(settings, { to, replyTo, subject, text, html }) {
  if (settings.provider === 'resend' && settings.resend_api_key) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${settings.resend_api_key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: settings.from_email || 'ShipMate HazDox <onboarding@resend.dev>',
          to: [to],
          reply_to: replyTo,
          subject,
          text,
          html,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return {
          status: 'Delivery Failed',
          note: json?.message || `Resend API HTTP ${resp.status}`,
        };
      }
      return {
        status: 'Sent via Resend API',
        note: `Delivered to ${to}${json?.id ? ` (ID: ${json.id})` : ''}`,
      };
    } catch (err) {
      return { status: 'Delivery Failed', note: err.message };
    }
  }

  if (settings.provider === 'smtp' && settings.smtp_host && settings.smtp_user && settings.smtp_pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: settings.smtp_host,
        port: Number(settings.smtp_port || 587),
        secure: Boolean(settings.smtp_secure),
        auth: {
          user: settings.smtp_user,
          pass: String(settings.smtp_pass || '').replace(/\s+/g, ''),
        },
      });
      const info = await transporter.sendMail({
        from: settings.from_email || settings.smtp_user,
        to,
        replyTo,
        subject,
        text,
        html,
      });
      return {
        status: 'Sent via SMTP',
        note: `Delivered to ${to}${info?.messageId ? ` (${info.messageId})` : ''}`,
      };
    } catch (err) {
      return { status: 'Delivery Failed', note: err.message };
    }
  }

  return {
    status: 'Email Redirect Ready',
    note: `Stored in system & prepared direct email redirect to ${to}`,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(UPLOADS_ROOT));

// Health & Summary
app.get('/api/health', async (req, res) => {
  try {
    const db = await getPool();
    const [[{ formsCount }]] = await db.query('SELECT COUNT(*) AS formsCount FROM library_forms');
    const [[{ usersCount }]] = await db.query('SELECT COUNT(*) AS usersCount FROM admin_users');
    const [[{ postsCount }]] = await db.query('SELECT COUNT(*) AS postsCount FROM blog_posts');
    const [[{ clientsCount }]] = await db.query('SELECT COUNT(*) AS clientsCount FROM sample_clients');
    const [[{ inquiriesCount }]] = await db.query('SELECT COUNT(*) AS inquiriesCount FROM hazdox_inquiries');
    const [[{ newInquiriesCount }]] = await db.query(
      "SELECT COUNT(*) AS newInquiriesCount FROM hazdox_inquiries WHERE status = 'New'"
    );
    const [[{ activeUsersCount }]] = await db.query(
      "SELECT COUNT(*) AS activeUsersCount FROM admin_users WHERE status = 'Active'"
    );
    const emailSettings = await getEmailSettings(db);
    res.json({
      ok: true,
      database: DB_CONFIG.database,
      host: `${DB_CONFIG.host}:${DB_CONFIG.port}`,
      tables: ['admin_users', 'library_forms', 'blog_posts', 'sample_clients', 'hazdox_inquiries', 'email_settings'],
      formsCount,
      usersCount,
      postsCount,
      clientsCount,
      inquiriesCount,
      newInquiriesCount,
      activeUsersCount,
      recipientEmail: emailSettings.recipient_email,
      emailProvider: emailSettings.provider,
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      database: DB_CONFIG.database,
      host: `${DB_CONFIG.host}:${DB_CONFIG.port}`,
      error: err.message,
    });
  }
});

// ==================== SAMPLE CLIENTS (CRUD) ====================
function normalizeClientWebsiteUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function mapClientRow(row) {
  return {
    id: row.id,
    name: row.name,
    sector_id: row.sector_id,
    sector_label: row.sector_label || DEFAULT_CLIENT_SECTORS[row.sector_id]?.sector || prettifyCategorySlug(row.sector_id),
    website_url: row.website_url || '',
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

function mapClientIndustryRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    value: row.slug,
    label: row.label,
    sector: row.label,
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

function groupClientRowsBySector(clients, industries = []) {
  const byId = new Map();
  const orderMap = new Map();

  industries.forEach((ind, idx) => {
    const slug = ind.slug || ind.value;
    if (!slug) return;
    orderMap.set(slug, Number(ind.sort_order ?? idx + 1));
    byId.set(slug, {
      id: slug,
      industryId: ind.id ?? null,
      sector: ind.label || ind.sector || DEFAULT_CLIENT_SECTORS[slug]?.sector || prettifyCategorySlug(slug),
      sort_order: Number(ind.sort_order ?? idx + 1),
      clients: [],
    });
  });

  for (const client of clients) {
    const sectorId = client.sector_id;
    if (!byId.has(sectorId)) {
      byId.set(sectorId, {
        id: sectorId,
        industryId: null,
        sector: client.sector_label || DEFAULT_CLIENT_SECTORS[sectorId]?.sector || prettifyCategorySlug(sectorId),
        sort_order: DEFAULT_CLIENT_SECTORS[sectorId]?.order ?? 999,
        clients: [],
      });
    }
    byId.get(sectorId).clients.push(client);
  }
  const groups = Array.from(byId.values());
  groups.sort((a, b) => {
    const orderA = orderMap.has(a.id) ? orderMap.get(a.id) : (DEFAULT_CLIENT_SECTORS[a.id]?.order ?? 999);
    const orderB = orderMap.has(b.id) ? orderMap.get(b.id) : (DEFAULT_CLIENT_SECTORS[b.id]?.order ?? 999);
    if (orderA !== orderB) return orderA - orderB;
    return a.sector.localeCompare(b.sector);
  });
  return groups;
}

// ==================== CLIENT INDUSTRIES (CRUD) ====================
app.get('/api/client-industries', async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM client_industries ORDER BY sort_order ASC, id ASC');
    res.json({ ok: true, industries: rows.map(mapClientIndustryRow) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/client-industries', requireAdminAuth, requirePermission('create'), async (req, res) => {
  try {
    const db = await getPool();
    const label = String(req.body?.label || req.body?.sector || '').trim();
    const slug = normalizeCategorySlug(req.body?.slug || label);
    const requestedOrder = Number(req.body?.sort_order);

    if (!label || !slug) {
      return res.status(400).json({ ok: false, error: 'Industry name is required.' });
    }

    const [existing] = await db.query(
      'SELECT id FROM client_industries WHERE slug = ? OR LOWER(label) = LOWER(?) LIMIT 1',
      [slug, label]
    );
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, error: `Industry "${label}" already exists.` });
    }

    let sortOrder = Number.isFinite(requestedOrder) && requestedOrder > 0 ? Math.floor(requestedOrder) : 0;
    if (!sortOrder) {
      const [[maxRow]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries');
      sortOrder = Number(maxRow?.m || 0) + 1;
    }

    const [insertRes] = await db.query(
      'INSERT INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)',
      [slug, label, sortOrder]
    );
    const [[created]] = await db.query('SELECT * FROM client_industries WHERE id = ?', [insertRes.insertId]);
    res.status(201).json({ ok: true, industry: mapClientIndustryRow(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/client-industries/:id', requireAdminAuth, requirePermission('edit'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM client_industries WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Industry not found.' });

    const label = String(req.body?.label ?? req.body?.sector ?? existing.label).trim();
    const sortOrder =
      req.body?.sort_order !== undefined && req.body?.sort_order !== ''
        ? Number(req.body.sort_order) || 0
        : Number(existing.sort_order || 0);
    if (!label) return res.status(400).json({ ok: false, error: 'Industry name is required.' });

    const [conflict] = await db.query(
      'SELECT id FROM client_industries WHERE LOWER(label) = LOWER(?) AND id <> ? LIMIT 1',
      [label, id]
    );
    if (conflict.length > 0) {
      return res.status(409).json({ ok: false, error: `Industry "${label}" already exists.` });
    }

    await db.query('UPDATE client_industries SET label = ?, sort_order = ? WHERE id = ?', [label, sortOrder, id]);
    await db.query('UPDATE sample_clients SET sector_label = ? WHERE sector_id = ?', [label, existing.slug]);
    const [[updated]] = await db.query('SELECT * FROM client_industries WHERE id = ?', [id]);
    res.json({ ok: true, industry: mapClientIndustryRow(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/client-industries/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM client_industries WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Industry not found.' });

    const [delClients] = await db.query('DELETE FROM sample_clients WHERE sector_id = ?', [existing.slug]);
    await db.query('DELETE FROM client_industries WHERE id = ?', [id]);
    res.json({
      ok: true,
      deletedId: id,
      deletedSlug: existing.slug,
      deletedClientsCount: Number(delClients.affectedRows || 0),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/clients', async (req, res) => {
  try {
    const db = await getPool();
    const [[clientRows], [indRows]] = await Promise.all([
      db.query('SELECT * FROM sample_clients ORDER BY sort_order ASC, id ASC'),
      db.query('SELECT * FROM client_industries ORDER BY sort_order ASC, id ASC'),
    ]);
    const clients = clientRows.map(mapClientRow);
    const industries = indRows.map(mapClientIndustryRow);
    res.json({ ok: true, clients, industries, groups: groupClientRowsBySector(clients, industries) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/clients', requireAdminAuth, requirePermission('create'), async (req, res) => {
  try {
    const db = await getPool();
    const name = String(req.body?.name || '').trim();
    const rawSectorId = String(req.body?.sector_id || '').trim();
    const rawSectorLabel = String(req.body?.sector_label || '').trim();
    const sectorId = normalizeCategorySlug(rawSectorId || rawSectorLabel);
    const [[existingInd]] = sectorId
      ? await db.query('SELECT * FROM client_industries WHERE slug = ? LIMIT 1', [sectorId])
      : [[null]];
    const sectorLabel =
      existingInd?.label ||
      rawSectorLabel ||
      DEFAULT_CLIENT_SECTORS[sectorId]?.sector ||
      prettifyCategorySlug(sectorId);
    const websiteUrl = normalizeClientWebsiteUrl(req.body?.website_url);
    const requestedOrder = Number(req.body?.sort_order);

    if (!name) return res.status(400).json({ ok: false, error: 'Client name is required.' });
    if (!sectorId || !sectorLabel) {
      return res.status(400).json({ ok: false, error: 'Industry sector is required.' });
    }

    if (!existingInd) {
      const [[maxInd]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries');
      await db.query('INSERT IGNORE INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)', [
        sectorId,
        sectorLabel,
        Number(maxInd?.m || 0) + 1,
      ]);
    }

    let sortOrder = Number.isFinite(requestedOrder) && requestedOrder > 0 ? Math.floor(requestedOrder) : 0;
    if (!sortOrder) {
      const [[maxRow]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM sample_clients');
      sortOrder = Number(maxRow?.m || 0) + 1;
    }

    const [insertRes] = await db.query(
      'INSERT INTO sample_clients (name, sector_id, sector_label, website_url, sort_order) VALUES (?, ?, ?, ?, ?)',
      [name, sectorId, sectorLabel, websiteUrl, sortOrder]
    );
    const [[created]] = await db.query('SELECT * FROM sample_clients WHERE id = ?', [insertRes.insertId]);
    res.status(201).json({ ok: true, client: mapClientRow(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/clients/:id', requireAdminAuth, requirePermission('edit'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM sample_clients WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Client not found.' });

    const name = String(req.body?.name ?? existing.name).trim();
    const rawSectorId = String(req.body?.sector_id ?? existing.sector_id).trim();
    const rawSectorLabel = String(req.body?.sector_label ?? '').trim();
    const sectorId = normalizeCategorySlug(rawSectorId || rawSectorLabel || existing.sector_id);
    const [[existingInd]] = sectorId
      ? await db.query('SELECT * FROM client_industries WHERE slug = ? LIMIT 1', [sectorId])
      : [[null]];
    const sectorLabel =
      existingInd?.label ||
      rawSectorLabel ||
      DEFAULT_CLIENT_SECTORS[sectorId]?.sector ||
      (sectorId === existing.sector_id ? existing.sector_label : prettifyCategorySlug(sectorId));
    const websiteUrl =
      req.body?.website_url !== undefined
        ? normalizeClientWebsiteUrl(req.body.website_url)
        : existing.website_url || '';
    const sortOrder =
      req.body?.sort_order !== undefined && req.body?.sort_order !== ''
        ? Number(req.body.sort_order) || 0
        : Number(existing.sort_order || 0);

    if (!name) return res.status(400).json({ ok: false, error: 'Client name is required.' });
    if (!sectorId || !sectorLabel) {
      return res.status(400).json({ ok: false, error: 'Industry sector is required.' });
    }

    if (!existingInd) {
      const [[maxInd]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries');
      await db.query('INSERT IGNORE INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)', [
        sectorId,
        sectorLabel,
        Number(maxInd?.m || 0) + 1,
      ]);
    }

    await db.query(
      'UPDATE sample_clients SET name = ?, sector_id = ?, sector_label = ?, website_url = ?, sort_order = ? WHERE id = ?',
      [name, sectorId, sectorLabel, websiteUrl, sortOrder, id]
    );
    const [[updated]] = await db.query('SELECT * FROM sample_clients WHERE id = ?', [id]);
    res.json({ ok: true, client: mapClientRow(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/clients/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [delRes] = await db.query('DELETE FROM sample_clients WHERE id = ?', [id]);
    if (!delRes.affectedRows) return res.status(404).json({ ok: false, error: 'Client not found.' });
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

function mapTrainingCourseRow(row) {
  return {
    id: Number(row.id),
    title: row.title,
    category: normalizeTrainingCategory(row.category),
    badge_label: row.badge_label || 'COURSE SYLLABUS PDF',
    pdf_url: row.pdf_url,
    pdf: row.pdf_url,
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapTrainingSectionRow(row) {
  return {
    id: Number(row.id),
    slug: row.slug,
    value: row.slug,
    label: row.label,
    eyebrow: row.eyebrow || '',
    description: row.description || '',
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

app.get('/api/training/sections', async (_req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM training_sections ORDER BY sort_order ASC, id ASC');
    res.json({ ok: true, sections: rows.map(mapTrainingSectionRow) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/training/sections', requireAdminAuth, requirePermission('create'), async (req, res) => {
  try {
    const db = await getPool();
    const label = String(req.body?.label || '').trim();
    const slug = normalizeTrainingSectionSlug(req.body?.slug || label);
    const eyebrow = String(req.body?.eyebrow || '').trim();
    const description = String(req.body?.description || '').trim();
    let sortOrder = Number(req.body?.sort_order);

    if (!label || !slug) {
      return res.status(400).json({ ok: false, error: 'Training section name is required.' });
    }
    const [existing] = await db.query(
      'SELECT id FROM training_sections WHERE slug = ? OR LOWER(label) = LOWER(?) LIMIT 1',
      [slug, label]
    );
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, error: `Training section "${label}" already exists.` });
    }
    if (!Number.isFinite(sortOrder) || sortOrder <= 0) {
      const [[maxRow]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM training_sections');
      sortOrder = Number(maxRow?.m || 0) + 1;
    }
    const [insertRes] = await db.query(
      'INSERT INTO training_sections (slug, label, eyebrow, description, sort_order) VALUES (?, ?, ?, ?, ?)',
      [slug, label, eyebrow, description, sortOrder]
    );
    const [[created]] = await db.query('SELECT * FROM training_sections WHERE id = ?', [insertRes.insertId]);
    res.status(201).json({ ok: true, section: mapTrainingSectionRow(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/training/sections/:id', requireAdminAuth, requirePermission('edit'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM training_sections WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Training section not found.' });

    const label = String(req.body?.label ?? existing.label).trim();
    const eyebrow = req.body?.eyebrow !== undefined ? String(req.body.eyebrow || '').trim() : existing.eyebrow || '';
    const description =
      req.body?.description !== undefined ? String(req.body.description || '').trim() : existing.description || '';
    const sortOrder =
      req.body?.sort_order !== undefined && req.body?.sort_order !== ''
        ? Number(req.body.sort_order) || 0
        : Number(existing.sort_order || 0);

    if (!label) return res.status(400).json({ ok: false, error: 'Training section name is required.' });
    const [conflict] = await db.query(
      'SELECT id FROM training_sections WHERE LOWER(label) = LOWER(?) AND id <> ? LIMIT 1',
      [label, id]
    );
    if (conflict.length > 0) {
      return res.status(409).json({ ok: false, error: `Training section "${label}" already exists.` });
    }
    await db.query(
      'UPDATE training_sections SET label = ?, eyebrow = ?, description = ?, sort_order = ? WHERE id = ?',
      [label, eyebrow, description, sortOrder, id]
    );
    const [[updated]] = await db.query('SELECT * FROM training_sections WHERE id = ?', [id]);
    res.json({ ok: true, section: mapTrainingSectionRow(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/training/sections/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM training_sections WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Training section not found.' });

    const [delCourses] = await db.query('DELETE FROM training_courses WHERE category = ?', [existing.slug]);
    await db.query('DELETE FROM training_sections WHERE id = ?', [id]);
    res.json({
      ok: true,
      deletedId: id,
      deletedSlug: existing.slug,
      deletedCoursesCount: Number(delCourses.affectedRows || 0),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/training/courses', async (req, res) => {
  try {
    const db = await getPool();
    const { category, search } = req.query;
    const clauses = [];
    const params = [];
    if (category && category !== 'all') {
      clauses.push('category = ?');
      params.push(normalizeTrainingCategory(category));
    }
    if (search && String(search).trim()) {
      clauses.push('(title LIKE ? OR badge_label LIKE ? OR pdf_url LIKE ?)');
      const like = `%${String(search).trim()}%`;
      params.push(like, like, like);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [[rows], [sectionRows]] = await Promise.all([
      db.query(`SELECT * FROM training_courses ${where} ORDER BY id DESC`, params),
      db.query('SELECT * FROM training_sections ORDER BY sort_order ASC, id ASC'),
    ]);
    res.json({
      ok: true,
      courses: rows.map(mapTrainingCourseRow),
      sections: sectionRows.map(mapTrainingSectionRow),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/training/courses', requireAdminAuth, requirePermission('create'), upload.single('pdfFile'), async (req, res) => {
  try {
    const db = await getPool();
    const title = String(req.body?.title || '').trim();
    const category = normalizeTrainingCategory(req.body?.category);
    const badgeLabel = String(req.body?.badge_label || 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
    const pdfUrl = req.file ? `/uploads/pdfs/${req.file.filename}` : String(req.body?.pdf_url || req.body?.pdf || '').trim();
    let sortOrder = Number(req.body?.sort_order);
    if (!title) return res.status(400).json({ ok: false, error: 'Course title is required.' });
    if (!pdfUrl) return res.status(400).json({ ok: false, error: 'Course Syllabus PDF (URL or uploaded file) is required.' });
    if (!Number.isFinite(sortOrder) || sortOrder <= 0) {
      const [[maxRow]] = await db.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM training_courses');
      sortOrder = Number(maxRow?.m || 0) + 1;
    }
    const [insertRes] = await db.query(
      'INSERT INTO training_courses (title, category, badge_label, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?)',
      [title, category, badgeLabel, pdfUrl, sortOrder]
    );
    const [[created]] = await db.query('SELECT * FROM training_courses WHERE id = ?', [insertRes.insertId]);
    res.status(201).json({ ok: true, course: mapTrainingCourseRow(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/training/courses/:id', requireAdminAuth, requirePermission('edit'), upload.single('pdfFile'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM training_courses WHERE id = ? LIMIT 1', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Training course not found.' });
    const title = String(req.body?.title ?? existing.title).trim();
    const category = normalizeTrainingCategory(req.body?.category ?? existing.category);
    const badgeLabel = String(req.body?.badge_label ?? existing.badge_label ?? 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
    const pdfUrl = req.file
      ? `/uploads/pdfs/${req.file.filename}`
      : String(req.body?.pdf_url || req.body?.pdf || existing.pdf_url).trim();
    const sortOrder =
      req.body?.sort_order !== undefined && req.body?.sort_order !== ''
        ? Number(req.body.sort_order) || 0
        : Number(existing.sort_order || 0);
    if (!title) return res.status(400).json({ ok: false, error: 'Course title is required.' });
    if (!pdfUrl) return res.status(400).json({ ok: false, error: 'Course Syllabus PDF is required.' });
    await db.query(
      'UPDATE training_courses SET title = ?, category = ?, badge_label = ?, pdf_url = ?, sort_order = ? WHERE id = ?',
      [title, category, badgeLabel, pdfUrl, sortOrder, id]
    );
    const [[updated]] = await db.query('SELECT * FROM training_courses WHERE id = ?', [id]);
    res.json({ ok: true, course: mapTrainingCourseRow(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/training/courses/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [delRes] = await db.query('DELETE FROM training_courses WHERE id = ?', [id]);
    if (!delRes.affectedRows) return res.status(404).json({ ok: false, error: 'Training course not found.' });
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin Login (verified against MySQL admin_users — generates and stores auth_token)
app.post('/api/admin/login', async (req, res) => {
  try {
    const db = await getPool();
    const login = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const remember = Boolean(req.body?.remember);

    const [[user]] = await db.query(
      'SELECT * FROM admin_users WHERE (username = ? OR email = ?) LIMIT 1',
      [login, login]
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Invalid username/email or password.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ ok: false, error: 'This user account is currently Inactive.' });
    }

    const token = generateAuthToken();
    const ttlMs = remember ? TOKEN_TTL_REMEMBER_MS : TOKEN_TTL_SESSION_MS;
    const expiresAt = new Date(Date.now() + ttlMs);

    await db.query(
      'UPDATE admin_users SET last_login_at = NOW(), auth_token = ?, token_expires_at = ? WHERE id = ?',
      [token, expiresAt, user.id]
    );
    const [[fresh]] = await db.query('SELECT * FROM admin_users WHERE id = ?', [user.id]);
    return res.json({
      ok: true,
      token,
      expires_at: expiresAt.toISOString(),
      remember,
      user: mapUser(fresh),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Verify active session token
app.get('/api/admin/me', requireAdminAuth, (req, res) => {
  return res.json({
    ok: true,
    user: mapUser(req.adminUser),
    expires_at: req.adminUser.token_expires_at || null,
  });
});

function maskEmailAddress(email) {
  const str = String(email || '').trim();
  const at = str.indexOf('@');
  if (at <= 1) return str;
  const local = str.slice(0, at);
  const domain = str.slice(at + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

// Admin Logout (removes auth_token from MySQL admin_users)
app.post('/api/admin/logout', async (req, res) => {
  try {
    const token = extractAuthToken(req);
    if (token) {
      const db = await getPool();
      await db.query(
        'UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE auth_token = ?',
        [token]
      );
    }
    return res.json({ ok: true, message: 'Signed out and token removed.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Forgot Password Step 1: Require real Email address only (no username), generate 6-digit OTP & send to that exact email
app.post('/api/admin/forgot-password', async (req, res) => {
  try {
    const db = await getPool();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address (usernames are not accepted).' });
    }

    const [[user]] = await db.query(
      'SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );
    if (!user) {
      return res.status(404).json({ ok: false, error: 'No admin account found with that email address.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ ok: false, error: 'This account is Inactive. Contact an administrator.' });
    }

    const settings = await getEmailSettings(db);
    // Always send strictly to the real email address entered by the user
    const targetEmail = user.email.trim().toLowerCase();

    // Require real email delivery (Gmail SMTP or Resend API) — never expose the verification code on screen
    const hasSmtp = Boolean(settings.smtp_host && settings.smtp_user && settings.smtp_pass);
    const hasResend = Boolean(settings.provider === 'resend' && settings.resend_api_key);
    if (!hasSmtp && !hasResend) {
      return res.status(503).json({
        ok: false,
        needs_smtp_setup: true,
        error:
          'Real Gmail SMTP is not configured yet. Sign in as Admin -> Settings -> Email API, select "Real SMTP Server", set Host "smtp.gmail.com", Port 587, your Gmail address, and a 16-character Google App Password (myaccount.google.com/apppasswords).',
      });
    }

    // Use SMTP automatically whenever SMTP credentials are saved, or Resend if selected
    const activeSettings = hasResend
      ? { ...settings, provider: 'resend' }
      : { ...settings, provider: 'smtp' };

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashPassword(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const subject = `ShipMate Admin Verification Code: ${code}`;
    const textBody = [
      `Hello ${user.full_name},`,
      '',
      'We received a request to reset your ShipMate Admin Portal password.',
      '',
      `Your 6-digit Gmail verification code is: ${code}`,
      '',
      'This code expires in 10 minutes. If you did not request a password reset, you can safely ignore this email.',
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 520px;">
        <h2 style="color: #0e7a3e; margin-bottom: 8px;">ShipMate Admin Password Reset</h2>
        <p>Hello <strong>${escapeHtmlBasic(user.full_name)}</strong>,</p>
        <p>Use the 6-digit verification code below to reset your ShipMate Admin Portal password:</p>
        <div style="margin: 20px 0; padding: 16px 24px; background: #f1f5f9; border-radius: 10px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 8px; color: #0b1f3a; font-family: monospace;">
          ${code}
        </div>
        <p style="font-size: 13px; color: #475569;">This code expires in <strong>10 minutes</strong>. If you did not request this reset, please ignore this email.</p>
      </div>
    `;

    const delivery = await dispatchRealEmail(activeSettings, {
      to: targetEmail,
      replyTo: targetEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });

    const sentViaApi = delivery.status === 'Sent via SMTP' || delivery.status === 'Sent via Resend API';
    if (!sentViaApi) {
      return res.status(502).json({
        ok: false,
        error: `Failed to send verification code to ${targetEmail}: ${delivery.note || 'Check your Gmail SMTP App Password in Settings.'}`,
      });
    }

    // Store hashed code in MySQL only after the real email succeeds
    await db.query('UPDATE password_reset_codes SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL', [user.id]);
    await db.query(
      'INSERT INTO password_reset_codes (user_id, target_email, code_hash, expires_at) VALUES (?, ?, ?, ?)',
      [user.id, targetEmail, codeHash, expiresAt]
    );

    const gmailInboxUrl = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent('"ShipMate Admin Verification Code"')}`;

    return res.json({
      ok: true,
      masked_email: maskEmailAddress(targetEmail),
      target_email: targetEmail,
      expires_in_minutes: 10,
      delivery_status: delivery.status,
      delivery_note: delivery.note,
      sent_via_api: true,
      gmail_inbox_url: gmailInboxUrl,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Forgot Password Step 2: Verify 6-digit code strictly against the real email address
app.post('/api/admin/verify-reset-code', async (req, res) => {
  try {
    const db = await getPool();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please provide the valid email address used to request the code.' });
    }
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ ok: false, error: 'Please enter the 6-digit verification code.' });
    }

    const [[user]] = await db.query(
      'SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );
    if (!user) {
      return res.status(404).json({ ok: false, error: 'No admin account found with that email address.' });
    }

    const [[record]] = await db.query(
      `SELECT * FROM password_reset_codes
       WHERE user_id = ? AND LOWER(target_email) = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [user.id, email]
    );

    if (!record) {
      return res.status(400).json({ ok: false, error: 'No active verification code found for this email. Please request a new code.' });
    }
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ ok: false, error: 'Verification code has expired. Please request a new code.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ ok: false, error: 'Too many invalid attempts. Please request a new code.' });
    }

    const valid = verifyPassword(code, record.code_hash);
    if (!valid) {
      const nextAttempts = record.attempts + 1;
      await db.query('UPDATE password_reset_codes SET attempts = ? WHERE id = ?', [nextAttempts, record.id]);
      const left = Math.max(0, 5 - nextAttempts);
      return res.status(400).json({
        ok: false,
        error: left > 0 ? `Invalid verification code (${left} attempt${left === 1 ? '' : 's'} left).` : 'Too many invalid attempts. Request a new code.',
      });
    }

    return res.json({
      ok: true,
      verified: true,
      email: user.email,
      masked_email: maskEmailAddress(record.target_email),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Forgot Password Step 3: Change password strictly after verifying 6-digit code for that email
app.post('/api/admin/reset-password', async (req, res) => {
  try {
    const db = await getPool();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || req.body?.password || '');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ ok: false, error: 'Valid email address and 6-digit verification code are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters long.' });
    }

    const [[user]] = await db.query(
      'SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );
    if (!user) {
      return res.status(404).json({ ok: false, error: 'No admin account found with that email address.' });
    }

    const [[record]] = await db.query(
      `SELECT * FROM password_reset_codes
       WHERE user_id = ? AND LOWER(target_email) = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [user.id, email]
    );

    if (!record || new Date(record.expires_at).getTime() < Date.now() || record.attempts >= 5) {
      return res.status(400).json({ ok: false, error: 'Verification code is invalid or expired. Please request a new code.' });
    }

    if (!verifyPassword(code, record.code_hash)) {
      await db.query('UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      return res.status(400).json({ ok: false, error: 'Invalid verification code.' });
    }

    await db.query(
      'UPDATE admin_users SET password_hash = ?, auth_token = NULL, token_expires_at = NULL WHERE id = ?',
      [hashPassword(newPassword), user.id]
    );
    await db.query('UPDATE password_reset_codes SET used_at = NOW() WHERE id = ?', [record.id]);

    return res.json({
      ok: true,
      email: user.email,
      message: 'Password updated successfully! You can now sign in with your new password.',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// ==================== USERS CRUD (shipmate_db.admin_users) ====================

app.get('/api/users', requireAdminAuth, async (req, res) => {
  try {
    const db = await getPool();
    const { role, search } = req.query;
    const clauses = [];
    const params = [];
    if (role && role !== 'all' && VALID_ROLES.has(String(role))) {
      clauses.push('role = ?');
      params.push(String(role));
    }
    if (search && String(search).trim()) {
      clauses.push('(full_name LIKE ? OR username LIKE ? OR email LIKE ?)');
      const like = `%${String(search).trim()}%`;
      params.push(like, like, like);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.query(`SELECT * FROM admin_users ${where} ORDER BY id ASC`, params);
    res.json({ ok: true, users: rows.map(mapUser) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/users', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const fullName = String(req.body.full_name || '').trim();
    const username = String(req.body.username || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = VALID_ROLES.has(req.body.role) ? req.body.role : 'Editor';
    const status = VALID_STATUSES.has(req.body.status) ? req.body.status : 'Active';
    const permissions = normalizePermissions(role, req.body.permissions);
    const permissionsJson = JSON.stringify(permissions);

    if (!fullName || !username || !email || password.length < 4) {
      return res.status(400).json({
        ok: false,
        error: 'Full name, username, email, and a password (min 4 chars) are required.',
      });
    }

    const [result] = await db.query(
      'INSERT INTO admin_users (full_name, username, email, password_hash, role, status, permissions_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [fullName, username, email, hashPassword(password), role, status, permissionsJson]
    );
    const [[created]] = await db.query('SELECT * FROM admin_users WHERE id = ?', [result.insertId]);
    res.status(201).json({ ok: true, user: mapUser(created) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, error: 'Username or email already exists.' });
    }
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/users/:id', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM admin_users WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'User not found.' });

    const fullName = String(req.body.full_name ?? existing.full_name).trim();
    const username = String(req.body.username ?? existing.username).trim().toLowerCase();
    const email = String(req.body.email ?? existing.email).trim().toLowerCase();
    const role = VALID_ROLES.has(req.body.role) ? req.body.role : existing.role;
    const status = VALID_STATUSES.has(req.body.status) ? req.body.status : existing.status;
    const permissions = normalizePermissions(
      role,
      req.body.permissions !== undefined ? req.body.permissions : resolveUserPermissions({ ...existing, role })
    );
    const permissionsJson = JSON.stringify(permissions);
    const newPass = String(req.body.password || '');
    const passwordHash = newPass.length >= 4 ? hashPassword(newPass) : existing.password_hash;

    if (status === 'Inactive') {
      await db.query(
        'UPDATE admin_users SET full_name = ?, username = ?, email = ?, password_hash = ?, role = ?, status = ?, permissions_json = ?, auth_token = NULL, token_expires_at = NULL WHERE id = ?',
        [fullName, username, email, passwordHash, role, status, permissionsJson, id]
      );
    } else {
      await db.query(
        'UPDATE admin_users SET full_name = ?, username = ?, email = ?, password_hash = ?, role = ?, status = ?, permissions_json = ? WHERE id = ?',
        [fullName, username, email, passwordHash, role, status, permissionsJson, id]
      );
    }
    const [[updated]] = await db.query('SELECT * FROM admin_users WHERE id = ?', [id]);
    res.json({ ok: true, user: mapUser(updated) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, error: 'Username or email already exists.' });
    }
    res.status(500).json({ ok: false, error: err.message });
  }
});

async function syncAutoIncrement(db, table) {
  try {
    await db.query(`ALTER TABLE \`${table}\` AUTO_INCREMENT = 1`);
  } catch {
    // Ignore if table cannot adjust auto-increment
  }
}

app.delete('/api/users/:id', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM admin_users');
    if (total <= 1) {
      return res.status(400).json({ ok: false, error: 'Cannot delete the last remaining user.' });
    }
    const [result] = await db.query('DELETE FROM admin_users WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: 'User not found.' });
    await syncAutoIncrement(db, 'admin_users');
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ==================== CATEGORIES CRUD (shipmate_db.categories) ====================

app.get('/api/categories', async (req, res) => {
  try {
    const db = await getPool();
    const { scope } = req.query;
    const [rows] =
      scope === 'library' || scope === 'blog'
        ? await db.query('SELECT * FROM categories WHERE scope = ? ORDER BY id DESC', [scope])
        : await db.query('SELECT * FROM categories ORDER BY scope ASC, id DESC');
    const mapped = rows.map(mapCategory);
    res.json({
      ok: true,
      categories: mapped,
      library: mapped.filter((c) => c.scope === 'library'),
      blog: mapped.filter((c) => c.scope === 'blog'),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/categories', requireAdminAuth, requirePermission('create'), async (req, res) => {
  try {
    const db = await getPool();
    const scope = req.body.scope === 'blog' ? 'blog' : req.body.scope === 'library' ? 'library' : '';
    const label = String(req.body.label || '').trim();
    const slug = normalizeCategorySlug(req.body.slug || label);
    const shortLabel =
      String(req.body.short_label || req.body.short || '').trim() || label.split(/[\s/]+/)[0].slice(0, 12);

    if (!scope) {
      return res.status(400).json({ ok: false, error: 'Category scope must be "library" or "blog".' });
    }
    if (!label || !slug) {
      return res.status(400).json({ ok: false, error: 'Category name is required.' });
    }

    const [[existing]] = await db.query(
      'SELECT * FROM categories WHERE scope = ? AND slug = ? LIMIT 1',
      [scope, slug]
    );
    if (existing) {
      return res.status(409).json({ ok: false, error: `Category "${existing.label}" already exists.` });
    }

    const [[maxRow]] = await db.query(
      'SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM categories WHERE scope = ?',
      [scope]
    );
    const nextOrder = Number(maxRow?.max_order || 0) + 1;

    const [result] = await db.query(
      'INSERT INTO categories (scope, slug, label, short_label, sort_order) VALUES (?, ?, ?, ?, ?)',
      [scope, slug, label, shortLabel, nextOrder]
    );
    const [[created]] = await db.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ ok: true, category: mapCategory(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/categories/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Category not found.' });

    const usageTable = existing.scope === 'library' ? 'library_forms' : 'blog_posts';
    const [[usedRow]] = await db.query(`SELECT COUNT(*) AS cnt FROM ${usageTable} WHERE category = ?`, [existing.slug]);
    if (Number(usedRow?.cnt || 0) > 0) {
      return res.status(400).json({
        ok: false,
        error: `Cannot delete "${existing.label}" while ${usedRow.cnt} item(s) still use it.`,
      });
    }

    await db.query('DELETE FROM categories WHERE id = ?', [id]);
    await syncAutoIncrement(db, 'categories');
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ==================== LIBRARY FORMS CRUD (shipmate_db.library_forms) ====================

app.get('/api/library/forms', async (req, res) => {
  try {
    const db = await getPool();
    const { category, search } = req.query;
    const clauses = [];
    const params = [];

    if (category && category !== 'all') {
      const cleanCat = normalizeCategorySlug(category);
      if (cleanCat) {
        clauses.push('category = ?');
        params.push(cleanCat);
      }
    }
    if (search && String(search).trim()) {
      clauses.push('(title LIKE ? OR meta LIKE ?)');
      const like = `%${String(search).trim()}%`;
      params.push(like, like);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.query(
      `SELECT * FROM library_forms ${where} ORDER BY id DESC`,
      params
    );
    res.json({ ok: true, forms: rows.map(mapForm) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post(
  '/api/library/forms',
  requireAdminAuth,
  requirePermission('create'),
  upload.fields([
    { name: 'imageFile', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const db = await getPool();
      const title = String(req.body.title || '').trim();
      const category = normalizeCategorySlug(req.body.category || 'ground');
      const meta = String(req.body.meta || '').trim();
      const sortOrder = Number.isFinite(Number(req.body.sort_order)) ? Number(req.body.sort_order) : 0;

      const uploadedImg = req.files?.imageFile?.[0];
      const uploadedPdf = req.files?.pdfFile?.[0];

      const imageUrl = uploadedImg
        ? `/uploads/images/${uploadedImg.filename}`
        : String(req.body.image_url || '').trim();
      const pdfUrl = uploadedPdf
        ? `/uploads/pdfs/${uploadedPdf.filename}`
        : String(req.body.pdf_url || '').trim();

      if (!title || !meta) {
        return res.status(400).json({ ok: false, error: 'Title and regulatory subtitle (meta) are required.' });
      }
      if (!category) {
        return res.status(400).json({ ok: false, error: 'Valid form category is required.' });
      }
      if (!imageUrl || !pdfUrl) {
        return res.status(400).json({ ok: false, error: 'Both preview image (file or URL) and PDF (file or URL) are required.' });
      }

      const [result] = await db.query(
        'INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
        [title, category, meta, imageUrl, pdfUrl, sortOrder]
      );
      const [[created]] = await db.query('SELECT * FROM library_forms WHERE id = ?', [result.insertId]);
      res.status(201).json({ ok: true, form: mapForm(created) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  }
);

app.put(
  '/api/library/forms/:id',
  requireAdminAuth,
  requirePermission('edit'),
  upload.fields([
    { name: 'imageFile', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const db = await getPool();
      const id = Number(req.params.id);
      const [[existing]] = await db.query('SELECT * FROM library_forms WHERE id = ?', [id]);
      if (!existing) return res.status(404).json({ ok: false, error: 'Form not found.' });

      const title = String(req.body.title ?? existing.title).trim();
      const category = normalizeCategorySlug(req.body.category ?? existing.category);
      const meta = String(req.body.meta ?? existing.meta).trim();
      const sortOrder =
        req.body.sort_order !== undefined && req.body.sort_order !== ''
          ? Number(req.body.sort_order)
          : existing.sort_order;

      const uploadedImg = req.files?.imageFile?.[0];
      const uploadedPdf = req.files?.pdfFile?.[0];

      const imageUrl = uploadedImg
        ? `/uploads/images/${uploadedImg.filename}`
        : String(req.body.image_url || existing.image_url).trim();
      const pdfUrl = uploadedPdf
        ? `/uploads/pdfs/${uploadedPdf.filename}`
        : String(req.body.pdf_url || existing.pdf_url).trim();

      if (!title || !meta || !category) {
        return res.status(400).json({ ok: false, error: 'Valid title, category, and subtitle are required.' });
      }

      await db.query(
        'UPDATE library_forms SET title = ?, category = ?, meta = ?, image_url = ?, pdf_url = ?, sort_order = ? WHERE id = ?',
        [title, category, meta, imageUrl, pdfUrl, sortOrder, id]
      );
      const [[updated]] = await db.query('SELECT * FROM library_forms WHERE id = ?', [id]);
      res.json({ ok: true, form: mapForm(updated) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  }
);

app.delete('/api/library/forms/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [result] = await db.query('DELETE FROM library_forms WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: 'Form not found.' });
    await syncAutoIncrement(db, 'library_forms');
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/library/forms/seed', requireAdminAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [existing] = await db.query('SELECT title FROM library_forms');
    const existingSet = new Set(existing.map((r) => r.title.toLowerCase()));
    const toInsert = SEED_FORMS.filter((f) => !existingSet.has(f[0].toLowerCase()));
    if (toInsert.length > 0) {
      await db.query(
        'INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES ?',
        [toInsert]
      );
    }
    const [rows] = await db.query('SELECT * FROM library_forms ORDER BY id DESC');
    res.json({ ok: true, inserted: toInsert.length, forms: rows.map(mapForm) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Inline Rich-Text Editor Image Upload
app.post('/api/uploads/image', requireAdminAuth, upload.single('imageFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'No image file provided.' });
  }
  return res.status(201).json({
    ok: true,
    url: `/uploads/images/${req.file.filename}`,
    filename: req.file.filename,
  });
});

// Inline Rich-Text Editor Video Upload (MP4, WebM, MOV, OGG up to 100MB)
app.post('/api/uploads/video', requireAdminAuth, videoUpload.single('videoFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'No video file provided.' });
  }
  return res.status(201).json({
    ok: true,
    url: `/uploads/videos/${req.file.filename}`,
    filename: req.file.filename,
    mimeType: req.file.mimetype || 'video/mp4',
  });
});

// ==================== BLOG POSTS CRUD (shipmate_db.blog_posts) ====================

app.get('/api/blog/posts', async (req, res) => {
  try {
    const db = await getPool();
    const { category, search } = req.query;
    const clauses = [];
    const params = [];
    if (category && category !== 'all') {
      const cleanCat = normalizeCategorySlug(category);
      if (cleanCat) {
        clauses.push('category = ?');
        params.push(cleanCat);
      }
    }
    if (search && String(search).trim()) {
      clauses.push('(title LIKE ? OR excerpt LIKE ? OR author LIKE ?)');
      const like = `%${String(search).trim()}%`;
      params.push(like, like, like);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.query(`SELECT * FROM blog_posts ${where} ORDER BY id DESC`, params);
    res.json({ ok: true, posts: rows.map(mapBlogPost) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/blog/posts', requireAdminAuth, requirePermission('create'), upload.single('imageFile'), async (req, res) => {
  try {
    const db = await getPool();
    const title = String(req.body.title || '').trim();
    const author = String(req.body.author || 'Steve Hunt').trim();
    const publishedDate = String(
      req.body.published_date ||
        new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    ).trim();
    const category = normalizeCategorySlug(req.body.category) || 'regulations';
    const categoryLabel = await resolveBlogCategoryLabel(db, category, req.body.category_label);
    const readTime = String(req.body.read_time || '4 min read').trim();
    const excerpt = sanitizeHtml(String(req.body.excerpt || '').trim());
    const sourceUrl = String(req.body.source_url || '').trim();
    const contentText = String(req.body.content_text || excerpt).trim();
    const imgContain = req.body.img_contain === 'true' || req.body.img_contain === '1' ? 1 : 0;

    const imageUrl = req.file
      ? `/uploads/images/${req.file.filename}`
      : String(req.body.image_url || '').trim();

    if (!title || !excerpt || !imageUrl) {
      return res.status(400).json({ ok: false, error: 'Title, excerpt, and featured image (URL or upload) are required.' });
    }

    const baseSlug = slugify(title);
    const [[existingSlug]] = await db.query('SELECT id FROM blog_posts WHERE slug = ?', [baseSlug]);
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const blocks = textToBlocks(contentText);

    const [result] = await db.query(
      `INSERT INTO blog_posts
       (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        title,
        publishedDate,
        author,
        category,
        categoryLabel,
        readTime,
        imageUrl,
        title,
        imgContain,
        sourceUrl,
        excerpt,
        JSON.stringify(blocks),
        JSON.stringify([]),
      ]
    );
    const [[created]] = await db.query('SELECT * FROM blog_posts WHERE id = ?', [result.insertId]);
    res.status(201).json({ ok: true, post: mapBlogPost(created) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/blog/posts/:id', requireAdminAuth, requirePermission('edit'), upload.single('imageFile'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM blog_posts WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Blog post not found.' });

    const title = String(req.body.title ?? existing.title).trim();
    const author = String(req.body.author ?? existing.author).trim();
    const publishedDate = String(req.body.published_date ?? existing.published_date).trim();
    const category = normalizeCategorySlug(req.body.category) || existing.category;
    const categoryLabel = await resolveBlogCategoryLabel(db, category, req.body.category_label);
    const readTime = String(req.body.read_time ?? existing.read_time).trim();
    const excerpt = sanitizeHtml(String(req.body.excerpt ?? existing.excerpt).trim());
    const sourceUrl = String(req.body.source_url ?? existing.source_url ?? '').trim();
    const imgContain =
      req.body.img_contain !== undefined
        ? req.body.img_contain === 'true' || req.body.img_contain === '1'
          ? 1
          : 0
        : existing.img_contain;

    const imageUrl = req.file
      ? `/uploads/images/${req.file.filename}`
      : String(req.body.image_url || existing.image_url).trim();

    let blocksJson = existing.blocks_json;
    if (req.body.content_text !== undefined) {
      const existingHtml = blocksToHtml(JSON.parse(existing.blocks_json || '[]'));
      if (String(req.body.content_text).trim() !== existingHtml.trim()) {
        blocksJson = JSON.stringify(textToBlocks(req.body.content_text));
      }
    }

    await db.query(
      `UPDATE blog_posts
       SET title = ?, published_date = ?, author = ?, category = ?, category_label = ?, read_time = ?,
           image_url = ?, image_alt = ?, img_contain = ?, source_url = ?, excerpt = ?, blocks_json = ?
       WHERE id = ?`,
      [title, publishedDate, author, category, categoryLabel, readTime, imageUrl, title, imgContain, sourceUrl, excerpt, blocksJson, id]
    );
    const [[updated]] = await db.query('SELECT * FROM blog_posts WHERE id = ?', [id]);
    res.json({ ok: true, post: mapBlogPost(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/blog/posts/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [result] = await db.query('DELETE FROM blog_posts WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: 'Blog post not found.' });
    await syncAutoIncrement(db, 'blog_posts');
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/blog/posts/seed', requireAdminAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [existing] = await db.query('SELECT slug FROM blog_posts');
    const slugSet = new Set(existing.map((r) => r.slug));
    const missing = REAL_BLOG_POSTS.filter((p) => !slugSet.has(p.id));
    if (missing.length > 0) {
      const rows = missing.map((p) => [
        p.id,
        p.title,
        p.date,
        p.author,
        VALID_BLOG_CATEGORIES[p.category] ? p.category : 'regulations',
        p.categoryLabel || VALID_BLOG_CATEGORIES[p.category] || 'Regulations',
        p.readTime || '4 min read',
        p.img,
        p.imgAlt || p.title,
        p.imgContain ? 1 : 0,
        p.sourceUrl || '',
        p.excerpt,
        JSON.stringify(p.blocks || []),
        JSON.stringify(p.links || []),
      ]);
      await db.query(
        `INSERT INTO blog_posts
         (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
         VALUES ?`,
        [rows]
      );
    }
    const [allRows] = await db.query('SELECT * FROM blog_posts ORDER BY id DESC');
    res.json({ ok: true, inserted: missing.length, posts: allRows.map(mapBlogPost) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ==================== EMAIL API SETTINGS & HAZDOX INQUIRIES ====================

app.get('/api/settings/email/public', async (req, res) => {
  try {
    const db = await getPool();
    const settings = await getEmailSettings(db);
    res.json({
      ok: true,
      recipient_email: settings.recipient_email,
      provider: settings.provider,
      auto_redirect: settings.auto_redirect,
    });
  } catch (err) {
    res.json({
      ok: true,
      recipient_email: DEFAULT_RECIPIENT_EMAIL,
      provider: 'mailto',
      auto_redirect: true,
    });
  }
});

app.get('/api/settings/email', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const settings = await getEmailSettings(db);
    res.json({ ok: true, settings });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/settings/email', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const existing = await getEmailSettings(db);
    const recipientEmail = String(req.body.recipient_email ?? existing.recipient_email).trim();
    const provider = VALID_EMAIL_PROVIDERS.has(req.body.provider) ? req.body.provider : existing.provider;
    const smtpHost = String(req.body.smtp_host ?? existing.smtp_host).trim();
    const smtpPort = Number.isFinite(Number(req.body.smtp_port)) ? Number(req.body.smtp_port) : existing.smtp_port;
    const smtpSecure = req.body.smtp_secure !== undefined ? (req.body.smtp_secure ? 1 : 0) : existing.smtp_secure ? 1 : 0;
    const smtpUser = String(req.body.smtp_user ?? existing.smtp_user).trim();
    const smtpPass =
      req.body.smtp_pass !== undefined && String(req.body.smtp_pass).trim() !== ''
        ? String(req.body.smtp_pass)
        : existing.smtp_pass;
    const fromEmail = String(req.body.from_email ?? existing.from_email).trim();
    const resendApiKey =
      req.body.resend_api_key !== undefined && String(req.body.resend_api_key).trim() !== ''
        ? String(req.body.resend_api_key).trim()
        : existing.resend_api_key;
    const autoRedirect =
      req.body.auto_redirect !== undefined ? (req.body.auto_redirect ? 1 : 0) : existing.auto_redirect ? 1 : 0;

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid recipient email address.' });
    }

    await db.query(
      `UPDATE email_settings
       SET recipient_email = ?, provider = ?, smtp_host = ?, smtp_port = ?, smtp_secure = ?,
           smtp_user = ?, smtp_pass = ?, from_email = ?, resend_api_key = ?, auto_redirect = ?
       WHERE id = 1`,
      [recipientEmail, provider, smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, fromEmail, resendApiKey, autoRedirect]
    );
    const updated = await getEmailSettings(db);
    res.json({ ok: true, settings: updated });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin endpoint: Send a live test email to verify Gmail SMTP / Resend API inbox delivery
app.post('/api/settings/email/test', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const settings = await getEmailSettings(db);
    const to = String(req.body?.to || settings.recipient_email || '').trim();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ ok: false, error: 'Please save a valid Destination Recipient Email first.' });
    }
    const hasSmtp = Boolean(settings.smtp_host && settings.smtp_user && settings.smtp_pass);
    const hasResend = Boolean(settings.provider === 'resend' && settings.resend_api_key);
    if (!hasSmtp && !hasResend) {
      return res.status(400).json({
        ok: false,
        error: 'Enter your Gmail SMTP Host (smtp.gmail.com), Gmail address, and 16-character Google App Password, then click Save first.',
      });
    }
    const activeSettings = hasResend
      ? { ...settings, provider: 'resend' }
      : { ...settings, provider: 'smtp' };

    const delivery = await dispatchRealEmail(activeSettings, {
      to,
      replyTo: to,
      subject: 'ShipMate Admin — Real Gmail SMTP Test Successful',
      text: `Hello,\n\nYour ShipMate Admin Gmail SMTP connection is working! Password reset 6-digit verification codes and website inquiries will now be delivered straight to ${to}.\n`,
      html: `<div style="font-family: Arial, sans-serif; color: #0f172a;"><h2 style="color:#0e7a3e;">Gmail SMTP Connected!</h2><p>Your ShipMate Admin email server is live. Real 6-digit password verification codes and website inquiries will now arrive directly in <strong>${escapeHtmlBasic(to)}</strong>.</p></div>`,
    });

    if (delivery.status === 'Sent via SMTP' || delivery.status === 'Sent via Resend API') {
      return res.json({ ok: true, deliveryStatus: delivery.status, message: `Test email sent to ${to}! Check your Gmail inbox.` });
    }
    return res.status(502).json({ ok: false, error: delivery.note || 'SMTP delivery failed. Verify your Gmail App Password.' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Public endpoint: Submit HazDox™ Inquiry (stores in MySQL, dispatches via Email API if configured, returns real email redirect URLs)
app.post('/api/inquiries/hazdox', async (req, res) => {
  try {
    const db = await getPool();
    const fullName = String(req.body.full_name || req.body.name || '').trim();
    const senderEmail = String(req.body.sender_email || req.body.email || '').trim().toLowerCase();
    const productTier = String(req.body.product_tier || req.body.products || '1-10').trim().slice(0, 40);
    const message = String(req.body.message || '').trim();
    const modes = Array.isArray(req.body.transport_modes)
      ? req.body.transport_modes.map((m) => String(m).trim()).filter(Boolean)
      : Array.isArray(req.body.modes)
      ? req.body.modes.map((m) => String(m).trim()).filter(Boolean)
      : [];

    if (!fullName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      return res.status(400).json({ ok: false, error: 'Full Name and a valid Work Email are required.' });
    }

    const settings = await getEmailSettings(db);
    const recipient = settings.recipient_email || DEFAULT_RECIPIENT_EMAIL;
    const preLinks = buildInquiryEmailData({
      recipient,
      fullName,
      senderEmail,
      modes,
      productTier,
      message,
    });

    const [insertRes] = await db.query(
      `INSERT INTO hazdox_inquiries
       (full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, email_delivery_status, email_delivery_note, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`,
      [
        fullName,
        senderEmail,
        recipient,
        preLinks.subject,
        JSON.stringify(modes),
        productTier,
        message,
        'Email Redirect Ready',
        `Prepared real email redirect to ${recipient}`,
      ]
    );

    const inquiryId = insertRes.insertId;
    const emailData = buildInquiryEmailData({
      recipient,
      fullName,
      senderEmail,
      modes,
      productTier,
      message,
      inquiryId,
    });

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="color: #0e7a3e;">New HazDox™ Inquiry #${inquiryId}</h2>
        <p><strong>Full Name:</strong> ${escapeHtmlBasic(fullName)}</p>
        <p><strong>Work Email:</strong> <a href="mailto:${escapeHtmlAttr(senderEmail)}">${escapeHtmlBasic(senderEmail)}</a></p>
        <p><strong>Transport Modes &amp; Carriers:</strong> ${escapeHtmlBasic(modes.join(', ') || 'Not specified')}</p>
        <p><strong>Hazardous Product Tier:</strong> ${escapeHtmlBasic(productTier)} Products</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p><strong>Project Details / Message:</strong></p>
        <p style="white-space: pre-wrap;">${escapeHtmlBasic(message || '(No additional message provided)')}</p>
      </div>
    `;

    const delivery = await dispatchRealEmail(settings, {
      to: recipient,
      replyTo: senderEmail,
      subject: emailData.subject,
      text: emailData.body,
      html: htmlBody,
    });

    await db.query(
      `UPDATE hazdox_inquiries
       SET subject = ?, email_delivery_status = ?, email_delivery_note = ?
       WHERE id = ?`,
      [emailData.subject, delivery.status, delivery.note, inquiryId]
    );

    const [[created]] = await db.query('SELECT * FROM hazdox_inquiries WHERE id = ?', [inquiryId]);
    res.status(201).json({
      ok: true,
      inquiry: mapInquiry(created),
      email: {
        recipient,
        provider: settings.provider,
        autoRedirect: settings.auto_redirect,
        deliveryStatus: delivery.status,
        deliveryNote: delivery.note,
        subject: emailData.subject,
        body: emailData.body,
        mailtoUrl: emailData.mailtoUrl,
        gmailUrl: emailData.gmailUrl,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Public endpoint: Submit Kit Order & Quote Request (stores in MySQL, dispatches via Email API if configured, returns Gmail/email redirect URLs)
app.post('/api/inquiries/kits', async (req, res) => {
  try {
    const db = await getPool();
    const fullName = String(req.body.full_name || req.body.name || '').trim();
    const senderEmail = String(req.body.sender_email || req.body.email || '').trim().toLowerCase();
    const systemCategory = String(req.body.system || req.body.product_tier || 'Passenger Safety (Airbags / Pretensioners)')
      .trim()
      .slice(0, 160);
    const notes = String(req.body.notes || req.body.message || '').trim();

    if (!fullName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      return res.status(400).json({ ok: false, error: 'Contact Name and a valid Email are required.' });
    }

    const settings = await getEmailSettings(db);
    const recipient = settings.recipient_email || DEFAULT_RECIPIENT_EMAIL;
    const preLinks = buildInquiryEmailData({
      inquiryType: 'kit',
      recipient,
      fullName,
      senderEmail,
      modes: [],
      productTier: systemCategory,
      message: notes,
    });

    const [insertRes] = await db.query(
      `INSERT INTO hazdox_inquiries
       (inquiry_type, full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, email_delivery_status, email_delivery_note, status)
       VALUES ('kit', ?, ?, ?, ?, '[]', ?, ?, ?, ?, 'New')`,
      [
        fullName,
        senderEmail,
        recipient,
        preLinks.subject,
        systemCategory,
        notes,
        'Email Redirect Ready',
        `Prepared real email redirect to ${recipient}`,
      ]
    );

    const inquiryId = insertRes.insertId;
    const emailData = buildInquiryEmailData({
      inquiryType: 'kit',
      recipient,
      fullName,
      senderEmail,
      modes: [],
      productTier: systemCategory,
      message: notes,
      inquiryId,
    });

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="color: #0b1f3a;">New Kit Order &amp; Quote Request #${inquiryId}</h2>
        <p><strong>Contact Name:</strong> ${escapeHtmlBasic(fullName)}</p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtmlAttr(senderEmail)}">${escapeHtmlBasic(senderEmail)}</a></p>
        <p><strong>Automotive System / Part Category:</strong> ${escapeHtmlBasic(systemCategory)}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p><strong>Estimated Kit Quantity &amp; Notes:</strong></p>
        <p style="white-space: pre-wrap;">${escapeHtmlBasic(notes || '(No additional notes provided)')}</p>
      </div>
    `;

    const delivery = await dispatchRealEmail(settings, {
      to: recipient,
      replyTo: senderEmail,
      subject: emailData.subject,
      text: emailData.body,
      html: htmlBody,
    });

    await db.query(
      `UPDATE hazdox_inquiries
       SET subject = ?, email_delivery_status = ?, email_delivery_note = ?
       WHERE id = ?`,
      [emailData.subject, delivery.status, delivery.note, inquiryId]
    );

    const [[created]] = await db.query('SELECT * FROM hazdox_inquiries WHERE id = ?', [inquiryId]);
    res.status(201).json({
      ok: true,
      inquiry: mapInquiry(created),
      email: {
        recipient,
        provider: settings.provider,
        autoRedirect: settings.auto_redirect,
        deliveryStatus: delivery.status,
        deliveryNote: delivery.note,
        subject: emailData.subject,
        body: emailData.body,
        mailtoUrl: emailData.mailtoUrl,
        gmailUrl: emailData.gmailUrl,
        gmailThreadUrl: emailData.gmailThreadUrl,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Public endpoint: Submit Contact Form Message (stores in MySQL, dispatches via Email API if configured, returns Gmail/email redirect URLs)
app.post('/api/inquiries/contact', async (req, res) => {
  try {
    const db = await getPool();
    const fullName = String(req.body.full_name || req.body.name || '').trim();
    const senderEmail = String(req.body.sender_email || req.body.email || '').trim().toLowerCase();
    const topic = String(req.body.topic || req.body.product_tier || 'General Inquiry').trim().slice(0, 160);
    const message = String(req.body.message || '').trim();

    if (!fullName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !message) {
      return res.status(400).json({ ok: false, error: 'Name, valid Email, and Message are required.' });
    }

    const settings = await getEmailSettings(db);
    const recipient = settings.recipient_email || DEFAULT_RECIPIENT_EMAIL;
    const preLinks = buildInquiryEmailData({
      inquiryType: 'contact',
      recipient,
      fullName,
      senderEmail,
      modes: [],
      productTier: topic,
      message,
    });

    const [insertRes] = await db.query(
      `INSERT INTO hazdox_inquiries
       (inquiry_type, full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, email_delivery_status, email_delivery_note, status)
       VALUES ('contact', ?, ?, ?, ?, '[]', ?, ?, ?, ?, 'New')`,
      [
        fullName,
        senderEmail,
        recipient,
        preLinks.subject,
        topic,
        message,
        'Email Redirect Ready',
        `Prepared real email redirect to ${recipient}`,
      ]
    );

    const inquiryId = insertRes.insertId;
    const emailData = buildInquiryEmailData({
      inquiryType: 'contact',
      recipient,
      fullName,
      senderEmail,
      modes: [],
      productTier: topic,
      message,
      inquiryId,
    });

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="color: #a61b29;">New Contact Message #${inquiryId}</h2>
        <p><strong>Name:</strong> ${escapeHtmlBasic(fullName)}</p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtmlAttr(senderEmail)}">${escapeHtmlBasic(senderEmail)}</a></p>
        <p><strong>Topic:</strong> ${escapeHtmlBasic(topic)}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p><strong>Message:</strong></p>
        <p style="white-space: pre-wrap;">${escapeHtmlBasic(message)}</p>
      </div>
    `;

    const delivery = await dispatchRealEmail(settings, {
      to: recipient,
      replyTo: senderEmail,
      subject: emailData.subject,
      text: emailData.body,
      html: htmlBody,
    });

    await db.query(
      `UPDATE hazdox_inquiries
       SET subject = ?, email_delivery_status = ?, email_delivery_note = ?
       WHERE id = ?`,
      [emailData.subject, delivery.status, delivery.note, inquiryId]
    );

    const [[created]] = await db.query('SELECT * FROM hazdox_inquiries WHERE id = ?', [inquiryId]);
    res.status(201).json({
      ok: true,
      inquiry: mapInquiry(created),
      email: {
        recipient,
        provider: settings.provider,
        autoRedirect: settings.auto_redirect,
        deliveryStatus: delivery.status,
        deliveryNote: delivery.note,
        subject: emailData.subject,
        body: emailData.body,
        mailtoUrl: emailData.mailtoUrl,
        gmailUrl: emailData.gmailUrl,
        gmailThreadUrl: emailData.gmailThreadUrl,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin endpoint: List all HazDox™ & Kit Inquiries stored in MySQL
app.get('/api/inquiries/hazdox', requireAdminAuth, async (req, res) => {
  try {
    const db = await getPool();
    const { status, search } = req.query;
    const clauses = [];
    const params = [];
    if (status && status !== 'all' && VALID_INQUIRY_STATUSES.has(String(status))) {
      clauses.push('status = ?');
      params.push(String(status));
    }
    if (search && String(search).trim()) {
      clauses.push('(full_name LIKE ? OR sender_email LIKE ? OR message LIKE ? OR product_tier LIKE ?)');
      const like = `%${String(search).trim()}%`;
      params.push(like, like, like, like);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.query(`SELECT * FROM hazdox_inquiries ${where} ORDER BY id DESC`, params);
    res.json({ ok: true, inquiries: rows.map(mapInquiry) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/inquiries/hazdox/:id', requireAdminAuth, requirePermission('edit'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[existing]] = await db.query('SELECT * FROM hazdox_inquiries WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, error: 'Inquiry not found.' });

    const nextStatus = VALID_INQUIRY_STATUSES.has(req.body.status) ? req.body.status : existing.status;
    await db.query('UPDATE hazdox_inquiries SET status = ? WHERE id = ?', [nextStatus, id]);
    const [[updated]] = await db.query('SELECT * FROM hazdox_inquiries WHERE id = ?', [id]);
    res.json({ ok: true, inquiry: mapInquiry(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/inquiries/hazdox/:id', requireAdminAuth, requirePermission('delete'), async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [result] = await db.query('DELETE FROM hazdox_inquiries WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: 'Inquiry not found.' });
    await syncAutoIncrement(db, 'hazdox_inquiries');
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ==================== DATABASE BACKUP & RESTORE (SQL) ====================
const BACKUP_TABLES = ['admin_users', 'categories', 'library_forms', 'blog_posts', 'client_industries', 'sample_clients', 'training_sections', 'training_courses', 'email_settings', 'hazdox_inquiries'];
const ALLOWED_BACKUP_TABLE_SET = new Set(BACKUP_TABLES);

function escapeMySqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (value instanceof Date) {
    return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
  }
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `'${str
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "''")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\0/g, '\\0')}'`;
}

function formatBackupFilename(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `shipmate-db-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.sql`;
}

async function generateMySqlBackupDump(db) {
  const now = new Date();
  const filename = formatBackupFilename(now);
  const lines = [
    '-- ============================================================================',
    `-- ShipMate, Inc. Database Backup (${DB_CONFIG.database})`,
    `-- Generated at: ${now.toISOString()}`,
    '-- ============================================================================',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
  ];
  const counts = {};

  for (const table of BACKUP_TABLES) {
    const [[createRow]] = await db.query(`SHOW CREATE TABLE \`${table}\``);
    const createSql = createRow?.['Create Table'] || createRow?.['Create View'] || '';
    const [rows] = await db.query(`SELECT * FROM \`${table}\``);
    counts[table] = rows.length;

    lines.push(`-- Table: ${table} (${rows.length} rows)`);
    if (createSql) {
      lines.push(`${createSql.replace(/^CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ')};`);
    }
    lines.push(`DELETE FROM \`${table}\`;`);

    if (rows.length > 0) {
      const columns = Object.keys(rows[0]);
      const colList = columns.map((c) => `\`${c}\``).join(', ');
      for (const row of rows) {
        const vals = columns.map((col) => {
          if (table === 'admin_users' && (col === 'auth_token' || col === 'token_expires_at')) {
            return 'NULL';
          }
          return escapeMySqlLiteral(row[col]);
        });
        lines.push(`INSERT INTO \`${table}\` (${colList}) VALUES (${vals.join(', ')});`);
      }
    }
    lines.push('');
  }

  lines.push('SET FOREIGN_KEY_CHECKS = 1;');
  lines.push('');

  const sql = lines.join('\n');
  const sizeBytes = Buffer.byteLength(sql, 'utf8');
  return { filename, generatedAt: now.toISOString(), counts, sql, sizeBytes };
}

async function getMySqlDatabaseStats(db) {
  const counts = {};
  for (const table of BACKUP_TABLES) {
    const [[row]] = await db.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
    counts[table] = Number(row?.cnt || 0);
  }

  let dbSizeBytes = 0;
  try {
    const [[sizeRow]] = await db.query(
      `SELECT COALESCE(SUM(data_length + index_length), 0) AS bytes
       FROM information_schema.TABLES
       WHERE table_schema = ? AND table_name <> 'database_backups'`,
      [DB_CONFIG.database]
    );
    dbSizeBytes = Number(sizeRow?.bytes || 0);
  } catch {
    dbSizeBytes = 0;
  }
  if (!dbSizeBytes) {
    const dump = await generateMySqlBackupDump(db);
    dbSizeBytes = dump.sizeBytes;
  }
  return { dbSizeBytes, counts };
}

function splitSqlStatementsForMySql(rawSql, isSqliteDump) {
  const statements = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < rawSql.length; i++) {
    const ch = rawSql[i];
    const next = rawSql[i + 1] || '';

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (!inSingle && !inDouble && !inBacktick) {
      if (ch === '-' && next === '-') {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    if (inSingle) {
      if (isSqliteDump) {
        if (ch === '\\') {
          current += '\\\\';
          continue;
        }
        if (ch === "'" && next === "'") {
          current += "''";
          i++;
          continue;
        }
        if (ch === "'") inSingle = false;
        current += ch;
        continue;
      }
      if (ch === '\\' && i + 1 < rawSql.length) {
        current += ch + next;
        i++;
        continue;
      }
      if (ch === "'" && next === "'") {
        current += "''";
        i++;
        continue;
      }
      if (ch === "'") inSingle = false;
      current += ch;
      continue;
    }

    if (inDouble) {
      if (ch === '"') {
        inDouble = false;
        current += '`';
        continue;
      }
      current += ch;
      continue;
    }

    if (inBacktick) {
      if (ch === '`') inBacktick = false;
      current += ch;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      current += ch;
    } else if (ch === '"') {
      inDouble = true;
      current += '`';
    } else if (ch === '`') {
      inBacktick = true;
      current += ch;
    } else if (ch === ';') {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const trailing = current.trim();
  if (trailing) statements.push(trailing);
  return statements;
}

function mapMySqlBackupRow(row) {
  let counts = {};
  try {
    counts = JSON.parse(row.counts_json || '{}');
  } catch {
    counts = {};
  }
  return {
    id: row.id,
    filename: row.filename,
    size_bytes: Number(row.size_bytes || 0),
    counts,
    created_by: row.created_by || '',
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

app.get('/api/database/backup', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const dump = await generateMySqlBackupDump(db);

    if (String(req.query.download || '') === '1') {
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${dump.filename}"`);
      return res.send(dump.sql);
    }

    res.json({
      ok: true,
      filename: dump.filename,
      generatedAt: dump.generatedAt,
      size_bytes: dump.sizeBytes,
      counts: dump.counts,
      sql: dump.sql,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/database/backups', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const [stats, [rows]] = await Promise.all([
      getMySqlDatabaseStats(db),
      db.query(
        'SELECT id, filename, size_bytes, counts_json, created_by, created_at FROM database_backups ORDER BY id DESC LIMIT 50'
      ),
    ]);
    res.json({
      ok: true,
      dbSizeBytes: stats.dbSizeBytes,
      counts: stats.counts,
      backups: rows.map(mapMySqlBackupRow),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/database/backups', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const dump = await generateMySqlBackupDump(db);
    const createdBy = req.adminUser?.full_name || req.adminUser?.username || 'Admin';

    let uniqueFilename = dump.filename;
    const [existing] = await db.query('SELECT id FROM database_backups WHERE filename = ? LIMIT 1', [uniqueFilename]);
    if (existing.length > 0) {
      uniqueFilename = uniqueFilename.replace(/\.sql$/i, `-${Date.now().toString().slice(-3)}.sql`);
    }

    const [insertRes] = await db.query(
      'INSERT INTO database_backups (filename, size_bytes, sql_content, counts_json, created_by) VALUES (?, ?, ?, ?, ?)',
      [uniqueFilename, dump.sizeBytes, dump.sql, JSON.stringify(dump.counts), createdBy]
    );
    const [[createdRow]] = await db.query(
      'SELECT id, filename, size_bytes, counts_json, created_by, created_at FROM database_backups WHERE id = ?',
      [insertRes.insertId]
    );
    const stats = await getMySqlDatabaseStats(db);

    res.status(201).json({
      ok: true,
      backup: mapMySqlBackupRow(createdRow),
      dbSizeBytes: stats.dbSizeBytes,
      counts: stats.counts,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/database/backups/:id/download', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [[row]] = await db.query(
      'SELECT id, filename, size_bytes, sql_content, created_at FROM database_backups WHERE id = ? LIMIT 1',
      [id]
    );
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Saved backup not found.' });
    }
    if (String(req.query.download || '') === '1') {
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${row.filename}"`);
      return res.send(row.sql_content);
    }
    res.json({
      ok: true,
      id: row.id,
      filename: row.filename,
      size_bytes: Number(row.size_bytes || 0),
      sql: row.sql_content,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/database/backups/:id', requireAdminAuth, requireAdminRole, async (req, res) => {
  try {
    const db = await getPool();
    const id = Number(req.params.id);
    const [delRes] = await db.query('DELETE FROM database_backups WHERE id = ?', [id]);
    if (!delRes.affectedRows) {
      return res.status(404).json({ ok: false, error: 'Saved backup not found.' });
    }
    const stats = await getMySqlDatabaseStats(db);
    res.json({ ok: true, deletedId: id, dbSizeBytes: stats.dbSizeBytes, counts: stats.counts });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/database/restore', requireAdminAuth, requireAdminRole, async (req, res) => {
  const db = await getPool();
  const conn = await db.getConnection();
  try {
    let sqlText = '';
    let sourceName = String(req.body?.filename || 'uploaded-backup.sql');

    if (req.body?.backupId !== undefined && req.body?.backupId !== null && req.body?.backupId !== '') {
      const [[backupRow]] = await conn.query(
        'SELECT id, filename, sql_content FROM database_backups WHERE id = ? LIMIT 1',
        [Number(req.body.backupId)]
      );
      if (!backupRow) {
        return res.status(404).json({ ok: false, error: 'Saved backup not found.' });
      }
      sqlText = String(backupRow.sql_content || '');
      sourceName = backupRow.filename;
    } else {
      sqlText = String(req.body?.sql || '');
    }

    if (!sqlText.trim()) {
      return res.status(400).json({ ok: false, error: 'Backup file is empty or invalid.' });
    }

    const isSqliteDump = /PRAGMA\s+foreign_keys/i.test(sqlText) && !/SET\s+FOREIGN_KEY_CHECKS/i.test(sqlText);
    const allStatements = splitSqlStatementsForMySql(sqlText, isSqliteDump);
    const executableStatements = [];
    const touchedTables = new Set();

    for (const stmt of allStatements) {
      const upper = stmt.replace(/\s+/g, ' ').trim().toUpperCase();
      if (
        !upper ||
        upper.startsWith('PRAGMA ') ||
        upper.startsWith('SET ') ||
        upper.startsWith('CREATE DATABASE ') ||
        upper.startsWith('USE ') ||
        upper.startsWith('CREATE TABLE ') ||
        upper.startsWith('CREATE INDEX ') ||
        upper === 'BEGIN' ||
        upper === 'BEGIN TRANSACTION' ||
        upper === 'COMMIT'
      ) {
        continue;
      }

      const delMatch = stmt.match(/^DELETE\s+FROM\s+`?([a-zA-Z0-9_]+)`?\s*$/i);
      if (delMatch) {
        const tbl = delMatch[1].toLowerCase();
        if (!ALLOWED_BACKUP_TABLE_SET.has(tbl)) {
          return res.status(400).json({ ok: false, error: `Unsupported table in backup: ${tbl}` });
        }
        touchedTables.add(tbl);
        executableStatements.push(`DELETE FROM \`${tbl}\``);
        continue;
      }

      const insMatch = stmt.match(/^INSERT\s+(?:(?:OR\s+REPLACE|OR\s+IGNORE|IGNORE)\s+)?INTO\s+`?([a-zA-Z0-9_]+)`?/i);
      if (insMatch) {
        const tbl = insMatch[1].toLowerCase();
        if (!ALLOWED_BACKUP_TABLE_SET.has(tbl)) {
          return res.status(400).json({ ok: false, error: `Unsupported table in backup: ${tbl}` });
        }
        touchedTables.add(tbl);
        const normalizedInsert = stmt
          .replace(/^INSERT\s+OR\s+REPLACE\s+INTO/i, 'REPLACE INTO')
          .replace(/^INSERT\s+OR\s+IGNORE\s+INTO/i, 'INSERT IGNORE INTO');
        executableStatements.push(normalizedInsert);
        continue;
      }

      return res.status(400).json({
        ok: false,
        error: 'Backup file contains unsupported SQL statements. Only ShipMate SQL backup files are allowed.',
      });
    }

    if (executableStatements.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'No valid ShipMate database records were found in this backup file.',
      });
    }

    const currentToken = extractAuthToken(req);
    const currentExpiresAt = req.adminUser?.token_expires_at || new Date(Date.now() + 12 * 60 * 60 * 1000);
    const currentUsername = req.adminUser?.username || '';
    const currentEmail = req.adminUser?.email || '';

    const preDeletes = [];
    for (const tbl of touchedTables) {
      const hasDelete = executableStatements.some((s) => s.toUpperCase() === `DELETE FROM \`${tbl.toUpperCase()}\``);
      if (!hasDelete) {
        preDeletes.push(`DELETE FROM \`${tbl}\``);
      }
    }

    const finalStatements = [...preDeletes, ...executableStatements];

    await conn.beginTransaction();
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const stmt of finalStatements) {
      await conn.query(stmt);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    if (currentToken) {
      const [[restoredSelf]] = await conn.query(
        'SELECT id FROM admin_users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1',
        [currentUsername, currentEmail]
      );
      if (restoredSelf) {
        await conn.query('UPDATE admin_users SET auth_token = ?, token_expires_at = ? WHERE id = ?', [
          currentToken,
          currentExpiresAt,
          restoredSelf.id,
        ]);
      } else {
        const [[fallbackAdmin]] = await conn.query(
          "SELECT id FROM admin_users WHERE role = 'Admin' AND status = 'Active' ORDER BY id ASC LIMIT 1"
        );
        if (fallbackAdmin) {
          await conn.query('UPDATE admin_users SET auth_token = ?, token_expires_at = ? WHERE id = ?', [
            currentToken,
            currentExpiresAt,
            fallbackAdmin.id,
          ]);
        }
      }
    }

    await conn.commit();

    const stats = await getMySqlDatabaseStats(db);
    res.json({
      ok: true,
      restoredFrom: sourceName,
      statementsExecuted: finalStatements.length,
      tablesRestored: Array.from(touchedTables),
      dbSizeBytes: stats.dbSizeBytes,
      counts: stats.counts,
    });
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback error
    }
    res.status(500).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.listen(PORT, async () => {
  console.log(`ShipMate API server listening on http://localhost:${PORT}`);
  try {
    await initDatabase();
    console.log(`Connected to MySQL (${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database})`);
  } catch (err) {
    console.warn(`MySQL not reachable yet (${err.message}).`);
  }
});
