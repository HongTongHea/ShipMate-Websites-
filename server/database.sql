-- ============================================================================
-- ShipMate, Inc. — Admin & Compliance Library Database (MySQL / phpMyAdmin)
-- Database: shipmate_db | Tables: admin_users, library_forms
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `shipmate_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `shipmate_db`;

-- 1. Admin & Staff Users Table
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('Admin','Editor','Viewer') NOT NULL DEFAULT 'Editor',
  `status` ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  `permissions_json` TEXT NULL DEFAULT NULL,
  `auth_token` VARCHAR(255) NULL DEFAULT NULL,
  `token_expires_at` TIMESTAMP NULL DEFAULT NULL,
  `last_login_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_username` (`username`),
  UNIQUE KEY `uniq_email` (`email`),
  KEY `idx_auth_token` (`auth_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Compliance Library Sample Documents & PDFs Table
CREATE TABLE IF NOT EXISTS `library_forms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'ground',
  `meta` VARCHAR(255) NOT NULL,
  `image_url` TEXT NOT NULL,
  `pdf_url` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category`),
  KEY `idx_sort_order` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. ShipMate Blog Posts Table (seeded from src/data/blogData.js)
CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(180) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `published_date` VARCHAR(80) NOT NULL,
  `author` VARCHAR(100) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'regulations',
  `category_label` VARCHAR(80) NOT NULL,
  `read_time` VARCHAR(40) NOT NULL DEFAULT '4 min read',
  `image_url` TEXT NOT NULL,
  `image_alt` VARCHAR(255) NOT NULL DEFAULT '',
  `img_contain` TINYINT(1) NOT NULL DEFAULT 0,
  `source_url` TEXT,
  `excerpt` TEXT NOT NULL,
  `blocks_json` LONGTEXT NOT NULL,
  `links_json` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_slug` (`slug`),
  KEY `idx_blog_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Custom Categories Table (Library Forms & Blog Posts)
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `scope` ENUM('library','blog') NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `short_label` VARCHAR(40) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_scope_slug` (`scope`, `slug`),
  KEY `idx_cat_scope` (`scope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Saved Database Backups History
CREATE TABLE IF NOT EXISTS `database_backups` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `filename` VARCHAR(180) NOT NULL,
  `size_bytes` INT UNSIGNED NOT NULL DEFAULT 0,
  `sql_content` LONGTEXT NOT NULL,
  `counts_json` TEXT NOT NULL,
  `created_by` VARCHAR(120) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_backup_filename` (`filename`),
  KEY `idx_backup_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Sample Client List Across Industries
CREATE TABLE IF NOT EXISTS `sample_clients` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(180) NOT NULL,
  `sector_id` VARCHAR(80) NOT NULL,
  `sector_label` VARCHAR(160) NOT NULL,
  `website_url` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sample_clients_sector` (`sector_id`),
  KEY `idx_sample_clients_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Client Industries Table (All Industries filter & management)
CREATE TABLE IF NOT EXISTS `client_industries` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(80) NOT NULL,
  `label` VARCHAR(160) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_client_industry_slug` (`slug`),
  KEY `idx_client_industry_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
