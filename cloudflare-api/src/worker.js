import { connect } from 'cloudflare:sockets';
import { scryptSync } from 'node:crypto';
import { REAL_BLOG_POSTS } from '../../src/data/blogData.js';
import { SAMPLE_CLIENTS } from '../../src/data/shipmateData.js';
import {
  DEFAULT_TRAINING_COURSES,
  DEFAULT_TRAINING_SECTIONS,
  normalizeTrainingCategory,
  normalizeTrainingSectionSlug,
} from '../../src/data/trainingData.js';

const DEFAULT_CLIENT_SECTORS = Object.fromEntries(
  SAMPLE_CLIENTS.map((g, idx) => [g.id, { id: g.id, sector: g.sector, order: idx + 1 }])
);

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
  const row = await db
    .prepare("SELECT label FROM categories WHERE scope = 'blog' AND slug = ? LIMIT 1")
    .bind(slug)
    .first();
  return row?.label || VALID_BLOG_CATEGORIES[slug] || prettifyCategorySlug(slug) || 'General';
}
const VALID_ROLES = new Set(['Admin', 'Editor', 'Viewer']);
const VALID_STATUSES = new Set(['Active', 'Inactive']);
const VALID_INQUIRY_STATUSES = new Set(['New', 'Reviewed', 'Replied']);
const VALID_EMAIL_PROVIDERS = new Set(['mailto', 'smtp', 'resend']);

const TOKEN_TTL_SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
const TOKEN_TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_D1_UPLOAD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB D1 fallback cap (use R2 for larger files)

const TRUSTED_IFRAME_SRC =
  /^https:\/\/(www\.youtube\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)[a-zA-Z0-9_\-?&=/%.]+$/i;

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

// ==================== CRYPTO & SECURITY HELPERS (WEB CRYPTO) ====================

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password) {
  const iterations = 100000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    keyMaterial,
    256
  );
  return `pbkdf2:${iterations}:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPassword(password, stored) {
  const raw = String(stored || '');
  const parts = raw.split(':');

  // Legacy MySQL Node scrypt format: "<saltHex>:<64ByteKeyHex>"
  if (parts.length === 2 && /^[0-9a-f]+$/i.test(parts[0]) && /^[0-9a-f]{128}$/i.test(parts[1])) {
    try {
      const derived = scryptSync(String(password), parts[0], 64).toString('hex');
      return timingSafeEqualHex(parts[1].toLowerCase(), derived.toLowerCase());
    } catch {
      return false;
    }
  }

  // Native Web Crypto PBKDF2 format: "pbkdf2:<iterations>:<saltHex>:<keyHex>"
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3];
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    keyMaterial,
    256
  );
  return timingSafeEqualHex(expectedHex, bytesToHex(new Uint8Array(derived)));
}

function generateAuthToken() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

function generateSixDigitCode() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function extractAuthToken(request, bodyObj = null) {
  const authHeader = String(request.headers.get('authorization') || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^bearer\s+/i, '').trim();
  }
  const customHeader = String(request.headers.get('x-auth-token') || '').trim();
  if (customHeader) return customHeader;
  const bodyToken = String(bodyObj?.token || '').trim();
  return bodyToken || '';
}

function maskEmailAddress(email) {
  const str = String(email || '').trim();
  const at = str.indexOf('@');
  if (at <= 1) return str;
  const local = str.slice(0, at);
  const domain = str.slice(at + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

// ==================== HTML & TEXT HELPERS ====================

function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return base || `post-${Date.now()}`;
}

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

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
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

// ==================== ROW MAPPERS ====================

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

function normalizeClientWebsiteUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function mapClient(row) {
  return {
    id: row.id,
    name: row.name,
    sector_id: row.sector_id,
    sector_label: row.sector_label || DEFAULT_CLIENT_SECTORS[row.sector_id]?.sector || prettifyCategorySlug(row.sector_id),
    website_url: row.website_url || '',
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapClientIndustry(row) {
  return {
    id: row.id,
    slug: row.slug,
    value: row.slug,
    label: row.label,
    sector: row.label,
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function groupClientsBySector(clients, industries = []) {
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
      const parsed = JSON.parse(user.permissions_json);
      return normalizePermissions(user.role, parsed);
    } catch {
      // fall through to role defaults
    }
  }
  return defaultPermissionsForRole(user.role);
}

function hasUserPermission(user, action) {
  if (!user) return false;
  if (user.role === 'Admin') return true;
  const perms = resolveUserPermissions(user);
  return Boolean(perms[action]);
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

// ==================== RESPONSE & CORS HELPERS ====================

function buildCorsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '*').trim();
  const origin = request.headers.get('origin') || '*';
  let allowOrigin = '*';
  if (allowed !== '*') {
    const list = allowed.split(',').map((s) => s.trim()).filter(Boolean);
    allowOrigin = list.includes(origin) ? origin : list[0] || '*';
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Auth-Token',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

// ==================== FILE STORAGE (R2 OR D1 FALLBACK) ====================

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function sanitizeFilename(originalName, fallbackExt) {
  const raw = String(originalName || `file${fallbackExt}`);
  const lastDot = raw.lastIndexOf('.');
  const ext = lastDot > 0 ? raw.slice(lastDot).toLowerCase().replace(/[^.a-z0-9]/g, '') || fallbackExt : fallbackExt;
  const base = (lastDot > 0 ? raw.slice(0, lastDot) : raw)
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'upload';
  return `${Date.now()}-${base}${ext}`;
}

async function storeUploadedFile(env, request, file, folder, fallbackExt) {
  const filename = sanitizeFilename(file.name, fallbackExt);
  const storageKey = `${folder}/${filename}`;
  const contentType = file.type || (fallbackExt === '.pdf' ? 'application/pdf' : fallbackExt === '.mp4' ? 'video/mp4' : 'image/jpeg');
  const buf = await file.arrayBuffer();
  const origin = new URL(request.url).origin;

  if (env.UPLOADS) {
    await env.UPLOADS.put(storageKey, buf, {
      httpMetadata: { contentType },
    });
    return { url: `${origin}/uploads/${storageKey}`, filename, contentType };
  }

  if (buf.byteLength > MAX_D1_UPLOAD_BYTES) {
    throw new Error(
      'File exceeds 1.5 MB D1 upload limit. Bind a Cloudflare R2 bucket (UPLOADS) in wrangler.toml for large PDFs/videos, or paste a direct URL.'
    );
  }

  const base64 = arrayBufferToBase64(buf);
  await env.DB.prepare(
    'INSERT OR REPLACE INTO uploaded_files (storage_key, content_type, data_base64, size_bytes) VALUES (?, ?, ?, ?)'
  )
    .bind(storageKey, contentType, base64, buf.byteLength)
    .run();

  return { url: `${origin}/uploads/${storageKey}`, filename, contentType };
}

// ==================== D1 SEEDING & SETTINGS ====================

let seededIsolate = false;

async function ensureSeeded(env) {
  if (seededIsolate) return;
  const db = env.DB;
  if (!db) throw new Error('D1 binding "DB" is not configured in wrangler.toml.');

  const defaultRecipient = env.HAZDOX_RECIPIENT_EMAIL || 'steve@shipmate.com';
  const defaultAdminUser = env.ADMIN_USER || 'admin';
  const defaultAdminPass = env.ADMIN_PASS || 'shipmate2026';

  // Ensure default email_settings row exists
  await db
    .prepare(
      `INSERT OR IGNORE INTO email_settings
       (id, recipient_email, provider, smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass, from_email, resend_api_key, auto_redirect)
       VALUES (1, ?, ?, '', 587, 0, '', '', ?, ?, 1)`
    )
    .bind(
      defaultRecipient,
      env.RESEND_API_KEY ? 'resend' : 'mailto',
      env.FROM_EMAIL || defaultRecipient,
      env.RESEND_API_KEY || ''
    )
    .run();

  // Seed default admin users if table is empty
  const userRow = await db.prepare('SELECT COUNT(*) AS cnt FROM admin_users').first();
  if (!userRow || Number(userRow.cnt) === 0) {
    const adminHash = await hashPassword(defaultAdminPass);
    const staffHash = await hashPassword('shipmate2026');
    const seedUsers = [
      ['Steven C. Hunt', defaultAdminUser, 'steve@shipmate.com', adminHash, 'Admin', 'Active'],
      ['Kris M. Hunt', 'kris', 'kris@shipmate.com', staffHash, 'Admin', 'Active'],
      ['Pamela C. Postuma', 'pamela', 'pamela@shipmate.com', staffHash, 'Editor', 'Active'],
      ['Christian Hunt', 'christian', 'christian@shipmate.com', staffHash, 'Editor', 'Active'],
    ];
    await db.batch(
      seedUsers.map((u) =>
        db
          .prepare(
            'INSERT OR IGNORE INTO admin_users (full_name, username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(...u)
      )
    );
  }

  // Seed default 16 library forms if table is empty
  const formRow = await db.prepare('SELECT COUNT(*) AS cnt FROM library_forms').first();
  if (!formRow || Number(formRow.cnt) === 0) {
    await db.batch(
      SEED_FORMS.map((f) =>
        db
          .prepare(
            'INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(...f)
      )
    );
  }

  // Seed default 9 blog posts if table is empty
  const blogRow = await db.prepare('SELECT COUNT(*) AS cnt FROM blog_posts').first();
  if ((!blogRow || Number(blogRow.cnt) === 0) && Array.isArray(REAL_BLOG_POSTS) && REAL_BLOG_POSTS.length > 0) {
    await db.batch(
      REAL_BLOG_POSTS.map((p) => {
        const cat = VALID_BLOG_CATEGORIES[p.category] ? p.category : 'regulations';
        return db
          .prepare(
            `INSERT OR IGNORE INTO blog_posts
             (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            p.id,
            p.title,
            p.date,
            p.author,
            cat,
            p.categoryLabel || VALID_BLOG_CATEGORIES[cat] || 'Regulations',
            p.readTime || '4 min read',
            p.img,
            p.imgAlt || p.title,
            p.imgContain ? 1 : 0,
            p.sourceUrl || '',
            p.excerpt,
            JSON.stringify(p.blocks || []),
            JSON.stringify(p.links || [])
          );
      })
    );
  }

  // Ensure categories table exists & seed defaults
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        scope TEXT NOT NULL CHECK (scope IN ('library', 'blog')),
        slug TEXT NOT NULL,
        label TEXT NOT NULL,
        short_label TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (scope, slug)
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_categories_scope ON categories (scope)').run();

  const catCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM categories').first();
  if (!catCountRow || Number(catCountRow.cnt) === 0) {
    await db.batch([
      ...DEFAULT_LIBRARY_CATEGORIES.map(([slug, label, shortLabel, order]) =>
        db
          .prepare(
            "INSERT OR IGNORE INTO categories (scope, slug, label, short_label, sort_order) VALUES ('library', ?, ?, ?, ?)"
          )
          .bind(slug, label, shortLabel, order)
      ),
      ...DEFAULT_BLOG_CATEGORIES.map(([slug, label, shortLabel, order]) =>
        db
          .prepare(
            "INSERT OR IGNORE INTO categories (scope, slug, label, short_label, sort_order) VALUES ('blog', ?, ?, ?, ?)"
          )
          .bind(slug, label, shortLabel, order)
      ),
    ]);
  }

  // Auto-migrate legacy CHECK (category IN ...) constraints on library_forms & blog_posts so custom categories work
  const lfSchema = await db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'library_forms'")
    .first();
  if (lfSchema?.sql && /CHECK\s*\(\s*category\s+IN/i.test(lfSchema.sql)) {
    await db.batch([
      db.prepare(`CREATE TABLE library_forms_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'ground',
        meta TEXT NOT NULL,
        image_url TEXT NOT NULL,
        pdf_url TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`),
      db.prepare(`INSERT INTO library_forms_new (id, title, category, meta, image_url, pdf_url, sort_order, created_at, updated_at)
        SELECT id, title, category, meta, image_url, pdf_url, sort_order, created_at, updated_at FROM library_forms`),
      db.prepare('DROP TABLE library_forms'),
      db.prepare('ALTER TABLE library_forms_new RENAME TO library_forms'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_library_forms_category ON library_forms (category)'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_library_forms_sort_order ON library_forms (sort_order)'),
    ]);
  }

  const bpSchema = await db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'blog_posts'")
    .first();
  if (bpSchema?.sql && /CHECK\s*\(\s*category\s+IN/i.test(bpSchema.sql)) {
    await db.batch([
      db.prepare(`CREATE TABLE blog_posts_new (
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
      )`),
      db.prepare(`INSERT INTO blog_posts_new (id, slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json, created_at, updated_at)
        SELECT id, slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json, created_at, updated_at FROM blog_posts`),
      db.prepare('DROP TABLE blog_posts'),
      db.prepare('ALTER TABLE blog_posts_new RENAME TO blog_posts'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts (category)'),
    ]);
  }

  // Ensure permissions_json column exists on admin_users
  try {
    const { results: userCols = [] } = await db.prepare('PRAGMA table_info(admin_users)').all();
    if (!userCols.some((c) => c.name === 'permissions_json')) {
      await db.prepare('ALTER TABLE admin_users ADD COLUMN permissions_json TEXT DEFAULT NULL').run();
    }
  } catch {
    // ignore if column already exists
  }

  // Ensure database_backups table exists
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS database_backups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL UNIQUE,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        sql_content TEXT NOT NULL,
        counts_json TEXT NOT NULL DEFAULT '{}',
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_database_backups_created ON database_backups (created_at)').run();

  // Ensure client_industries table exists & seed default 14 industries if empty
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS client_industries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_client_industries_sort ON client_industries (sort_order)').run();

  const indCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM client_industries').first();
  if ((!indCountRow || Number(indCountRow.cnt) === 0) && Array.isArray(SAMPLE_CLIENTS) && SAMPLE_CLIENTS.length > 0) {
    await db.batch(
      SAMPLE_CLIENTS.map((group, idx) =>
        db
          .prepare('INSERT OR IGNORE INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)')
          .bind(group.id, group.sector, idx + 1)
      )
    );
  }

  // Ensure sample_clients table exists & seed default 14 industries (130 clients) if empty
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS sample_clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        sector_id TEXT NOT NULL,
        sector_label TEXT NOT NULL,
        website_url TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_sample_clients_sector ON sample_clients (sector_id)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_sample_clients_sort ON sample_clients (sort_order)').run();
  await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_sample_clients_unique ON sample_clients (sector_id, name)').run();

  const clientCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM sample_clients').first();
  if ((!clientCountRow || Number(clientCountRow.cnt) === 0) && Array.isArray(SAMPLE_CLIENTS) && SAMPLE_CLIENTS.length > 0) {
    const seedRows = [];
    let order = 1;
    for (const group of SAMPLE_CLIENTS) {
      for (const [clientName, clientUrl] of group.clients || []) {
        seedRows.push([clientName, group.id, group.sector, clientUrl || '', order++]);
      }
    }
    const chunkSize = 50;
    for (let i = 0; i < seedRows.length; i += chunkSize) {
      const slice = seedRows.slice(i, i + chunkSize);
      await db.batch(
        slice.map((row) =>
          db
            .prepare(
              'INSERT OR IGNORE INTO sample_clients (name, sector_id, sector_label, website_url, sort_order) VALUES (?, ?, ?, ?, ?)'
            )
            .bind(...row)
        )
      );
    }
  }

  // Ensure training_sections table exists & seed default sections if empty
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS training_sections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL,
        eyebrow TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_training_sections_sort ON training_sections (sort_order)').run();

  const trainingSectionCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM training_sections').first();
  if ((!trainingSectionCountRow || Number(trainingSectionCountRow.cnt) === 0) && Array.isArray(DEFAULT_TRAINING_SECTIONS) && DEFAULT_TRAINING_SECTIONS.length > 0) {
    await db.batch(
      DEFAULT_TRAINING_SECTIONS.map((sec, idx) =>
        db
          .prepare(
            'INSERT OR IGNORE INTO training_sections (slug, label, eyebrow, description, sort_order) VALUES (?, ?, ?, ?, ?)'
          )
          .bind(
            sec.slug,
            sec.label,
            sec.eyebrow || '',
            sec.description || '',
            Number(sec.sort_order || idx + 1)
          )
      )
    );
  }

  // Ensure training_courses table exists & seed default 16 ShipMate course syllabi if empty
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS training_courses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'dg-transport',
        badge_label TEXT NOT NULL DEFAULT 'COURSE SYLLABUS PDF',
        pdf_url TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_training_courses_category ON training_courses (category)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_training_courses_sort ON training_courses (sort_order)').run();
  await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_training_courses_unique ON training_courses (title, category)').run();

  const trainingCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM training_courses').first();
  if ((!trainingCountRow || Number(trainingCountRow.cnt) === 0) && Array.isArray(DEFAULT_TRAINING_COURSES) && DEFAULT_TRAINING_COURSES.length > 0) {
    await db.batch(
      DEFAULT_TRAINING_COURSES.map((course, idx) =>
        db
          .prepare(
            'INSERT OR IGNORE INTO training_courses (title, category, badge_label, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?)'
          )
          .bind(
            course.title,
            normalizeTrainingCategory(course.category),
            course.badge_label || 'COURSE SYLLABUS PDF',
            course.pdf_url,
            Number(course.sort_order || idx + 1)
          )
      )
    );
  }

  seededIsolate = true;
}

async function getEmailSettings(env) {
  const defaultRecipient = env.HAZDOX_RECIPIENT_EMAIL || 'steve@shipmate.com';
  const row = await env.DB.prepare('SELECT * FROM email_settings WHERE id = 1 LIMIT 1').first();
  if (row) {
    return {
      recipient_email: row.recipient_email || defaultRecipient,
      provider: VALID_EMAIL_PROVIDERS.has(row.provider) ? row.provider : 'mailto',
      smtp_host: row.smtp_host || '',
      smtp_port: Number(row.smtp_port || 587),
      smtp_secure: Boolean(row.smtp_secure),
      smtp_user: row.smtp_user || '',
      smtp_pass: row.smtp_pass || '',
      from_email: row.from_email || row.smtp_user || defaultRecipient,
      resend_api_key: row.resend_api_key || env.RESEND_API_KEY || '',
      auto_redirect: Boolean(row.auto_redirect),
      updated_at: row.updated_at || null,
    };
  }
  return {
    recipient_email: defaultRecipient,
    provider: env.RESEND_API_KEY ? 'resend' : 'mailto',
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_pass: '',
    from_email: defaultRecipient,
    resend_api_key: env.RESEND_API_KEY || '',
    auto_redirect: true,
    updated_at: null,
  };
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(String(str || ''));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function wrapBase64Lines(b64) {
  return String(b64 || '').replace(/(.{76})/g, '$1\r\n');
}

function isValidResendKey(key) {
  const clean = String(key || '').trim().replace(/^Bearer\s+/i, '');
  return /^re_[A-Za-z0-9_-]{10,}$/.test(clean);
}

function hasSmtpConfig(settings) {
  return Boolean(
    String(settings?.smtp_host || '').trim() &&
      String(settings?.smtp_user || '').trim() &&
      String(settings?.smtp_pass || '').trim()
  );
}

async function sendViaCloudflareSmtp(settings, { to, replyTo, subject, text, html }) {
  const host = String(settings.smtp_host || '').trim();
  const user = String(settings.smtp_user || '').trim();
  const pass = String(settings.smtp_pass || '').replace(/\s+/g, '').trim();
  if (!host || !user || !pass) {
    return { status: 'Delivery Failed', note: 'Incomplete SMTP host, username, or password.' };
  }

  let port = Number(settings.smtp_port || 587);
  let useImplicitTls = Boolean(settings.smtp_secure) || port === 465;

  // Gmail supports implicit TLS on port 465 with the exact same App Password (avoids STARTTLS hangs on serverless sockets)
  if (host.toLowerCase() === 'smtp.gmail.com' && port === 587) {
    port = 465;
    useImplicitTls = true;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let socket = null;
  let reader = null;
  let writer = null;
  let buffer = '';

  const readResponse = async () => {
    const deadline = Date.now() + 12000;
    while (true) {
      const lines = buffer.split('\r\n');
      for (let i = 0; i < lines.length - 1; i += 1) {
        const line = lines[i];
        const m = line.match(/^(\d{3}) (.*)$/);
        if (m) {
          const full = lines.slice(0, i + 1).join('\n');
          buffer = lines.slice(i + 1).join('\r\n');
          return { code: Number(m[1]), message: full };
        }
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw new Error('SMTP server response timed out.');
      const res = await Promise.race([
        reader.read(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP server response timed out.')), remaining)),
      ]);
      if (res.done) throw new Error('SMTP connection closed unexpectedly.');
      buffer += decoder.decode(res.value, { stream: true });
    }
  };

  const sendCommand = async (cmd) => {
    await writer.write(encoder.encode(`${cmd}\r\n`));
    return readResponse();
  };

  try {
    socket = connect(
      { hostname: host, port },
      { secureTransport: useImplicitTls ? 'on' : 'starttls', allowHalfOpen: false }
    );
    reader = socket.readable.getReader();
    writer = socket.writable.getWriter();

    const greeting = await readResponse();
    if (greeting.code !== 220) {
      throw new Error(`SMTP greeting failed (${greeting.code}): ${greeting.message}`);
    }

    let ehlo = await sendCommand('EHLO shipmate.com');
    if (ehlo.code !== 250) {
      throw new Error(`SMTP EHLO failed (${ehlo.code}): ${ehlo.message}`);
    }

    if (!useImplicitTls) {
      const stls = await sendCommand('STARTTLS');
      if (stls.code !== 220) {
        throw new Error(`SMTP STARTTLS failed (${stls.code}): ${stls.message}`);
      }
      reader.releaseLock();
      writer.releaseLock();
      socket = socket.startTls();
      reader = socket.readable.getReader();
      writer = socket.writable.getWriter();
      buffer = '';
      ehlo = await sendCommand('EHLO shipmate.com');
      if (ehlo.code !== 250) {
        throw new Error(`SMTP post-TLS EHLO failed (${ehlo.code}): ${ehlo.message}`);
      }
    }

    const authToken = toBase64Utf8(`\u0000${user}\u0000${pass}`);
    const authRes = await sendCommand(`AUTH PLAIN ${authToken}`);
    if (authRes.code !== 235) {
      throw new Error(`SMTP login rejected (${authRes.code}): check your Gmail address & 16-character Google App Password.`);
    }

    const envelopeFrom = user.includes('@') ? user : String(settings.from_email || user).trim();
    const mailFromRes = await sendCommand(`MAIL FROM:<${envelopeFrom}>`);
    if (mailFromRes.code !== 250) {
      throw new Error(`SMTP MAIL FROM failed (${mailFromRes.code}): ${mailFromRes.message}`);
    }

    const rcptRes = await sendCommand(`RCPT TO:<${to}>`);
    if (rcptRes.code !== 250 && rcptRes.code !== 251) {
      throw new Error(`SMTP RCPT TO failed (${rcptRes.code}): ${rcptRes.message}`);
    }

    const dataRes = await sendCommand('DATA');
    if (dataRes.code !== 354) {
      throw new Error(`SMTP DATA failed (${dataRes.code}): ${dataRes.message}`);
    }

    const boundary = `shipmate_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const encodedSubject = `=?UTF-8?B?${toBase64Utf8(subject)}?=`;
    const msgId = `<${Date.now()}.${Math.random().toString(36).slice(2)}@shipmate.com>`;
    const plainB64 = wrapBase64Lines(toBase64Utf8(text || ''));
    const htmlB64 = wrapBase64Lines(toBase64Utf8(html || text || ''));

    const rawMessage = [
      `From: ShipMate <${envelopeFrom}>`,
      `To: <${to}>`,
      replyTo ? `Reply-To: <${replyTo}>` : null,
      `Subject: ${encodedSubject}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: ${msgId}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      plainB64,
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      htmlB64,
      `--${boundary}--`,
      '.',
      '',
    ]
      .filter((line) => line !== null)
      .join('\r\n');

    await writer.write(encoder.encode(rawMessage));
    const sendRes = await readResponse();
    if (sendRes.code !== 250) {
      throw new Error(`SMTP message rejected (${sendRes.code}): ${sendRes.message}`);
    }

    try {
      await sendCommand('QUIT');
    } catch {
      // Ignore QUIT close errors
    }

    return {
      status: 'Sent via SMTP',
      note: `Delivered to ${to} via ${host}:${port}`,
    };
  } catch (err) {
    return {
      status: 'Delivery Failed',
      note: err?.message || 'SMTP connection failed.',
    };
  } finally {
    try { reader?.releaseLock(); } catch {}
    try { writer?.releaseLock(); } catch {}
    try { await socket?.close(); } catch {}
  }
}

async function dispatchRealEmail(settings, { to, replyTo, subject, text, html }) {
  if (settings.provider === 'smtp' && hasSmtpConfig(settings)) {
    return sendViaCloudflareSmtp(settings, { to, replyTo, subject, text, html });
  }

  const cleanKey = String(settings.resend_api_key || '')
    .trim()
    .replace(/^Bearer\s+/i, '');
  if (settings.provider === 'resend' && cleanKey) {
    if (!/^re_[A-Za-z0-9_-]{10,}$/.test(cleanKey)) {
      return {
        status: 'Delivery Failed',
        note: 'API key is invalid. A Resend API key must start with "re_" (create one at resend.com/api-keys and save it in Admin -> Settings -> Email API).',
      };
    }

    const sendWithFrom = async (fromAddr) => {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [to],
          reply_to: replyTo,
          subject,
          text,
          html,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      return { ok: resp.ok, status: resp.status, json };
    };

    try {
      const primaryFrom = settings.from_email || 'ShipMate <onboarding@resend.dev>';
      let result = await sendWithFrom(primaryFrom);

      // If custom domain is not yet verified in Resend, automatically fall back to onboarding@resend.dev
      if (
        !result.ok &&
        primaryFrom !== 'ShipMate <onboarding@resend.dev>' &&
        /domain is not verified|not verified/i.test(String(result.json?.message || ''))
      ) {
        result = await sendWithFrom('ShipMate <onboarding@resend.dev>');
      }

      if (!result.ok) {
        return {
          status: 'Delivery Failed',
          note: result.json?.message || `Resend API HTTP ${result.status}`,
        };
      }
      return {
        status: 'Sent via Resend API',
        note: `Delivered to ${to}${result.json?.id ? ` (ID: ${result.json.id})` : ''}`,
      };
    } catch (err) {
      return { status: 'Delivery Failed', note: err.message };
    }
  }

  if (settings.provider === 'smtp') {
    return {
      status: 'Delivery Failed',
      note: 'SMTP settings are incomplete. Please fill SMTP Host, Gmail / SMTP Username, and your 16-character Google App Password in Settings.',
    };
  }

  return {
    status: 'Email Redirect Ready',
    note: `Stored in Cloudflare D1 & prepared direct email redirect to ${to}`,
  };
}

async function requireAdminAuth(request, env, corsHeaders) {
  const token = extractAuthToken(request);
  if (!token) {
    return {
      error: jsonResponse({ ok: false, error: 'Authentication required. Please sign in.' }, 401, corsHeaders),
    };
  }
  const user = await env.DB.prepare('SELECT * FROM admin_users WHERE auth_token = ? LIMIT 1')
    .bind(token)
    .first();
  if (!user) {
    return {
      error: jsonResponse(
        { ok: false, error: 'Invalid or expired session token. Please sign in again.' },
        401,
        corsHeaders
      ),
    };
  }
  if (user.status !== 'Active') {
    await env.DB.prepare('UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE id = ?')
      .bind(user.id)
      .run();
    return {
      error: jsonResponse({ ok: false, error: 'This user account is currently Inactive.' }, 403, corsHeaders),
    };
  }
  if (user.token_expires_at && new Date(user.token_expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE id = ?')
      .bind(user.id)
      .run();
    return {
      error: jsonResponse({ ok: false, error: 'Session expired. Please sign in again.' }, 401, corsHeaders),
    };
  }
  return { user, token };
}

// ==================== MAIN WORKER ROUTER ====================

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    try {
      // Serve uploaded files from R2 or D1
      const uploadMatch = pathname.match(/^\/uploads\/(images|pdfs|videos)\/([^/]+)$/);
      if (method === 'GET' && uploadMatch) {
        const storageKey = `${uploadMatch[1]}/${decodeURIComponent(uploadMatch[2])}`;
        const extraDisposition =
          uploadMatch[1] === 'pdfs'
            ? { 'Content-Disposition': `inline; filename="${decodeURIComponent(uploadMatch[2]).replace(/"/g, '')}"` }
            : {};
        if (env.UPLOADS) {
          const obj = await env.UPLOADS.get(storageKey);
          if (obj) {
            return new Response(obj.body, {
              headers: {
                'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
                'Cache-Control': 'public, max-age=31536000, immutable',
                ...extraDisposition,
                ...corsHeaders,
              },
            });
          }
        }
        const row = await env.DB.prepare(
          'SELECT content_type, data_base64 FROM uploaded_files WHERE storage_key = ? LIMIT 1'
        )
          .bind(storageKey)
          .first();
        if (!row) {
          return new Response('File not found', { status: 404, headers: corsHeaders });
        }
        return new Response(base64ToUint8Array(row.data_base64), {
          headers: {
            'Content-Type': row.content_type || 'application/octet-stream',
            'Cache-Control': 'public, max-age=31536000, immutable',
            ...extraDisposition,
            ...corsHeaders,
          },
        });
      }

      await ensureSeeded(env);
      const db = env.DB;

      // -------------------- HEALTH --------------------
      if (method === 'GET' && (pathname === '/api/health' || pathname === '/')) {
        const [f, u, p, i, ni, au, cl, tc, emailSettings] = await Promise.all([
          db.prepare('SELECT COUNT(*) AS c FROM library_forms').first(),
          db.prepare('SELECT COUNT(*) AS c FROM admin_users').first(),
          db.prepare('SELECT COUNT(*) AS c FROM blog_posts').first(),
          db.prepare('SELECT COUNT(*) AS c FROM hazdox_inquiries').first(),
          db.prepare("SELECT COUNT(*) AS c FROM hazdox_inquiries WHERE status = 'New'").first(),
          db.prepare("SELECT COUNT(*) AS c FROM admin_users WHERE status = 'Active'").first(),
          db.prepare('SELECT COUNT(*) AS c FROM sample_clients').first(),
          db.prepare('SELECT COUNT(*) AS c FROM training_courses').first(),
          getEmailSettings(env),
        ]);
        return jsonResponse(
          {
            ok: true,
            runtime: 'cloudflare-workers-d1',
            database: 'shipmate_db (Cloudflare D1)',
            host: 'Cloudflare Edge',
            tables: ['admin_users', 'library_forms', 'blog_posts', 'sample_clients', 'training_sections', 'training_courses', 'hazdox_inquiries', 'email_settings'],
            formsCount: Number(f?.c || 0),
            usersCount: Number(u?.c || 0),
            postsCount: Number(p?.c || 0),
            clientsCount: Number(cl?.c || 0),
            trainingCoursesCount: Number(tc?.c || 0),
            inquiriesCount: Number(i?.c || 0),
            newInquiriesCount: Number(ni?.c || 0),
            activeUsersCount: Number(au?.c || 0),
            recipientEmail: emailSettings.recipient_email,
            emailProvider: emailSettings.provider,
          },
          200,
          corsHeaders
        );
      }

      // -------------------- CLIENT INDUSTRIES (CRUD) --------------------
      if (pathname === '/api/client-industries') {
        if (method === 'GET') {
          const { results = [] } = await db
            .prepare('SELECT * FROM client_industries ORDER BY sort_order ASC, id ASC')
            .all();
          return jsonResponse({ ok: true, industries: results.map(mapClientIndustry) }, 200, corsHeaders);
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to add industries.' }, 403, corsHeaders);
          }

          const body = await readJsonBody(request);
          const label = String(body.label || body.sector || '').trim();
          const slug = normalizeCategorySlug(body.slug || label);
          const requestedOrder = Number(body.sort_order);

          if (!label || !slug) {
            return jsonResponse({ ok: false, error: 'Industry name is required.' }, 400, corsHeaders);
          }

          const existing = await db
            .prepare('SELECT id FROM client_industries WHERE slug = ? OR LOWER(label) = LOWER(?) LIMIT 1')
            .bind(slug, label)
            .first();
          if (existing) {
            return jsonResponse({ ok: false, error: `Industry "${label}" already exists.` }, 409, corsHeaders);
          }

          let sortOrder = Number.isFinite(requestedOrder) && requestedOrder > 0 ? Math.floor(requestedOrder) : 0;
          if (!sortOrder) {
            const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries').first();
            sortOrder = Number(maxRow?.m || 0) + 1;
          }

          const now = new Date().toISOString();
          const res = await db
            .prepare('INSERT INTO client_industries (slug, label, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
            .bind(slug, label, sortOrder, now, now)
            .run();
          const created = await db
            .prepare('SELECT * FROM client_industries WHERE id = ?')
            .bind(res.meta.last_row_id)
            .first();
          return jsonResponse({ ok: true, industry: mapClientIndustry(created) }, 201, corsHeaders);
        }
      }

      const industryMatch = pathname.match(/^\/api\/client-industries\/(\d+)$/);
      if (industryMatch) {
        const id = Number(industryMatch[1]);
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit industries.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM client_industries WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Industry not found.' }, 404, corsHeaders);

          const body = await readJsonBody(request);
          const label = String(body.label ?? body.sector ?? existing.label).trim();
          const sortOrder =
            body.sort_order !== undefined && body.sort_order !== ''
              ? Number(body.sort_order) || 0
              : Number(existing.sort_order || 0);
          if (!label) return jsonResponse({ ok: false, error: 'Industry name is required.' }, 400, corsHeaders);

          const conflict = await db
            .prepare('SELECT id FROM client_industries WHERE LOWER(label) = LOWER(?) AND id <> ? LIMIT 1')
            .bind(label, id)
            .first();
          if (conflict) {
            return jsonResponse({ ok: false, error: `Industry "${label}" already exists.` }, 409, corsHeaders);
          }

          const now = new Date().toISOString();
          await db.batch([
            db
              .prepare('UPDATE client_industries SET label = ?, sort_order = ?, updated_at = ? WHERE id = ?')
              .bind(label, sortOrder, now, id),
            db
              .prepare('UPDATE sample_clients SET sector_label = ?, updated_at = ? WHERE sector_id = ?')
              .bind(label, now, existing.slug),
          ]);
          const updated = await db.prepare('SELECT * FROM client_industries WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, industry: mapClientIndustry(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete industries.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM client_industries WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Industry not found.' }, 404, corsHeaders);

          const countRow = await db
            .prepare('SELECT COUNT(*) AS cnt FROM sample_clients WHERE sector_id = ?')
            .bind(existing.slug)
            .first();
          const deletedClientsCount = Number(countRow?.cnt || 0);

          await db.batch([
            db.prepare('DELETE FROM sample_clients WHERE sector_id = ?').bind(existing.slug),
            db.prepare('DELETE FROM client_industries WHERE id = ?').bind(id),
          ]);
          return jsonResponse({ ok: true, deletedId: id, deletedSlug: existing.slug, deletedClientsCount }, 200, corsHeaders);
        }
      }

      // -------------------- SAMPLE CLIENTS (CRUD) --------------------
      if (pathname === '/api/clients') {
        if (method === 'GET') {
          const [{ results: clientRows = [] }, { results: indRows = [] }] = await Promise.all([
            db.prepare('SELECT * FROM sample_clients ORDER BY sort_order ASC, id ASC').all(),
            db.prepare('SELECT * FROM client_industries ORDER BY sort_order ASC, id ASC').all(),
          ]);
          const clients = clientRows.map(mapClient);
          const industries = indRows.map(mapClientIndustry);
          return jsonResponse(
            { ok: true, clients, industries, groups: groupClientsBySector(clients, industries) },
            200,
            corsHeaders
          );
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to add clients.' }, 403, corsHeaders);
          }

          const body = await readJsonBody(request);
          const name = String(body.name || '').trim();
          const rawSectorId = String(body.sector_id || '').trim();
          const rawSectorLabel = String(body.sector_label || '').trim();
          const sectorId = normalizeCategorySlug(rawSectorId || rawSectorLabel);
          const existingInd = sectorId
            ? await db.prepare('SELECT * FROM client_industries WHERE slug = ? LIMIT 1').bind(sectorId).first()
            : null;
          const sectorLabel =
            existingInd?.label ||
            rawSectorLabel ||
            DEFAULT_CLIENT_SECTORS[sectorId]?.sector ||
            prettifyCategorySlug(sectorId);
          const websiteUrl = normalizeClientWebsiteUrl(body.website_url);
          const requestedOrder = Number(body.sort_order);

          if (!name) {
            return jsonResponse({ ok: false, error: 'Client name is required.' }, 400, corsHeaders);
          }
          if (!sectorId || !sectorLabel) {
            return jsonResponse({ ok: false, error: 'Industry sector is required.' }, 400, corsHeaders);
          }

          if (!existingInd) {
            const maxInd = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries').first();
            await db
              .prepare('INSERT OR IGNORE INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)')
              .bind(sectorId, sectorLabel, Number(maxInd?.m || 0) + 1)
              .run();
          }

          let sortOrder = Number.isFinite(requestedOrder) && requestedOrder > 0 ? Math.floor(requestedOrder) : 0;
          if (!sortOrder) {
            const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM sample_clients').first();
            sortOrder = Number(maxRow?.m || 0) + 1;
          }

          const duplicateClient = await db
            .prepare('SELECT id FROM sample_clients WHERE sector_id = ? AND LOWER(name) = LOWER(?) LIMIT 1')
            .bind(sectorId, name)
            .first();
          if (duplicateClient) {
            return jsonResponse(
              { ok: false, error: `Client "${name}" already exists in ${sectorLabel}.` },
              409,
              corsHeaders
            );
          }

          const now = new Date().toISOString();
          const res = await db
            .prepare(
              'INSERT INTO sample_clients (name, sector_id, sector_label, website_url, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(name, sectorId, sectorLabel, websiteUrl, sortOrder, now, now)
            .run();
          const created = await db
            .prepare('SELECT * FROM sample_clients WHERE id = ?')
            .bind(res.meta.last_row_id)
            .first();
          return jsonResponse({ ok: true, client: mapClient(created) }, 201, corsHeaders);
        }
      }

      const clientMatch = pathname.match(/^\/api\/clients\/(\d+)$/);
      if (clientMatch) {
        const id = Number(clientMatch[1]);
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit clients.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM sample_clients WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Client not found.' }, 404, corsHeaders);

          const body = await readJsonBody(request);
          const name = String(body.name ?? existing.name).trim();
          const rawSectorId = String(body.sector_id ?? existing.sector_id).trim();
          const rawSectorLabel = String(body.sector_label ?? '').trim();
          const sectorId = normalizeCategorySlug(rawSectorId || rawSectorLabel || existing.sector_id);
          const existingInd = sectorId
            ? await db.prepare('SELECT * FROM client_industries WHERE slug = ? LIMIT 1').bind(sectorId).first()
            : null;
          const sectorLabel =
            existingInd?.label ||
            rawSectorLabel ||
            DEFAULT_CLIENT_SECTORS[sectorId]?.sector ||
            (sectorId === existing.sector_id ? existing.sector_label : prettifyCategorySlug(sectorId));
          const websiteUrl =
            body.website_url !== undefined
              ? normalizeClientWebsiteUrl(body.website_url)
              : existing.website_url || '';
          const sortOrder =
            body.sort_order !== undefined && body.sort_order !== ''
              ? Number(body.sort_order) || 0
              : Number(existing.sort_order || 0);

          if (!name) {
            return jsonResponse({ ok: false, error: 'Client name is required.' }, 400, corsHeaders);
          }
          if (!sectorId || !sectorLabel) {
            return jsonResponse({ ok: false, error: 'Industry sector is required.' }, 400, corsHeaders);
          }

          if (!existingInd) {
            const maxInd = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM client_industries').first();
            await db
              .prepare('INSERT OR IGNORE INTO client_industries (slug, label, sort_order) VALUES (?, ?, ?)')
              .bind(sectorId, sectorLabel, Number(maxInd?.m || 0) + 1)
              .run();
          }

          await db
            .prepare(
              'UPDATE sample_clients SET name = ?, sector_id = ?, sector_label = ?, website_url = ?, sort_order = ?, updated_at = ? WHERE id = ?'
            )
            .bind(name, sectorId, sectorLabel, websiteUrl, sortOrder, new Date().toISOString(), id)
            .run();
          const updated = await db.prepare('SELECT * FROM sample_clients WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, client: mapClient(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete clients.' }, 403, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM sample_clients WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'Client not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // -------------------- TRAINING SECTIONS (CRUD) --------------------
      const mapTrainingSection = (row) => ({
        id: Number(row.id),
        slug: row.slug,
        value: row.slug,
        label: row.label,
        eyebrow: row.eyebrow || '',
        description: row.description || '',
        sort_order: Number(row.sort_order || 0),
        created_at: row.created_at,
        updated_at: row.updated_at,
      });

      if (pathname === '/api/training/sections') {
        if (method === 'GET') {
          const { results = [] } = await db
            .prepare('SELECT * FROM training_sections ORDER BY sort_order ASC, id ASC')
            .all();
          return jsonResponse({ ok: true, sections: results.map(mapTrainingSection) }, 200, corsHeaders);
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to add training sections.' }, 403, corsHeaders);
          }

          const body = await readJsonBody(request);
          const label = String(body.label || '').trim();
          const slug = normalizeTrainingSectionSlug(body.slug || label);
          const eyebrow = String(body.eyebrow || '').trim();
          const description = String(body.description || '').trim();
          const requestedOrder = Number(body.sort_order);

          if (!label || !slug) {
            return jsonResponse({ ok: false, error: 'Training section name is required.' }, 400, corsHeaders);
          }

          const existing = await db
            .prepare('SELECT id FROM training_sections WHERE slug = ? OR LOWER(label) = LOWER(?) LIMIT 1')
            .bind(slug, label)
            .first();
          if (existing) {
            return jsonResponse({ ok: false, error: `Training section "${label}" already exists.` }, 409, corsHeaders);
          }

          let sortOrder = Number.isFinite(requestedOrder) && requestedOrder > 0 ? Math.floor(requestedOrder) : 0;
          if (!sortOrder) {
            const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM training_sections').first();
            sortOrder = Number(maxRow?.m || 0) + 1;
          }

          const now = new Date().toISOString();
          const res = await db
            .prepare(
              'INSERT INTO training_sections (slug, label, eyebrow, description, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(slug, label, eyebrow, description, sortOrder, now, now)
            .run();
          const created = await db
            .prepare('SELECT * FROM training_sections WHERE id = ?')
            .bind(res.meta.last_row_id)
            .first();
          return jsonResponse({ ok: true, section: mapTrainingSection(created) }, 201, corsHeaders);
        }
      }

      const trainingSectionMatch = pathname.match(/^\/api\/training\/sections\/(\d+)$/);
      if (trainingSectionMatch) {
        const id = Number(trainingSectionMatch[1]);
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit training sections.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM training_sections WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Training section not found.' }, 404, corsHeaders);

          const body = await readJsonBody(request);
          const label = String(body.label ?? existing.label).trim();
          const eyebrow = body.eyebrow !== undefined ? String(body.eyebrow || '').trim() : existing.eyebrow || '';
          const description =
            body.description !== undefined ? String(body.description || '').trim() : existing.description || '';
          const sortOrder =
            body.sort_order !== undefined && body.sort_order !== ''
              ? Number(body.sort_order) || 0
              : Number(existing.sort_order || 0);
          if (!label) return jsonResponse({ ok: false, error: 'Training section name is required.' }, 400, corsHeaders);

          const conflict = await db
            .prepare('SELECT id FROM training_sections WHERE LOWER(label) = LOWER(?) AND id <> ? LIMIT 1')
            .bind(label, id)
            .first();
          if (conflict) {
            return jsonResponse({ ok: false, error: `Training section "${label}" already exists.` }, 409, corsHeaders);
          }

          const now = new Date().toISOString();
          await db
            .prepare(
              'UPDATE training_sections SET label = ?, eyebrow = ?, description = ?, sort_order = ?, updated_at = ? WHERE id = ?'
            )
            .bind(label, eyebrow, description, sortOrder, now, id)
            .run();
          const updated = await db.prepare('SELECT * FROM training_sections WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, section: mapTrainingSection(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete training sections.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM training_sections WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Training section not found.' }, 404, corsHeaders);

          const countRow = await db
            .prepare('SELECT COUNT(*) AS cnt FROM training_courses WHERE category = ?')
            .bind(existing.slug)
            .first();
          const deletedCoursesCount = Number(countRow?.cnt || 0);

          await db.batch([
            db.prepare('DELETE FROM training_courses WHERE category = ?').bind(existing.slug),
            db.prepare('DELETE FROM training_sections WHERE id = ?').bind(id),
          ]);
          return jsonResponse(
            { ok: true, deletedId: id, deletedSlug: existing.slug, deletedCoursesCount },
            200,
            corsHeaders
          );
        }
      }

      // -------------------- TRAINING COURSES CRUD --------------------
      const mapTrainingCourse = (row) => ({
        id: Number(row.id),
        title: row.title,
        category: normalizeTrainingCategory(row.category),
        badge_label: row.badge_label || 'COURSE SYLLABUS PDF',
        pdf_url: row.pdf_url,
        pdf: row.pdf_url,
        sort_order: Number(row.sort_order || 0),
        created_at: row.created_at,
        updated_at: row.updated_at,
      });

      if (pathname === '/api/training/courses') {
        if (method === 'GET') {
          const category = url.searchParams.get('category');
          const search = url.searchParams.get('search');
          const clauses = [];
          const params = [];
          if (category && category !== 'all') {
            clauses.push('category = ?');
            params.push(normalizeTrainingCategory(category));
          }
          if (search && search.trim()) {
            clauses.push('(title LIKE ? OR badge_label LIKE ? OR pdf_url LIKE ?)');
            const like = `%${search.trim()}%`;
            params.push(like, like, like);
          }
          const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
          const [{ results = [] }, { results: sectionRows = [] }] = await Promise.all([
            db
              .prepare(`SELECT * FROM training_courses ${where} ORDER BY id DESC`)
              .bind(...params)
              .all(),
            db.prepare('SELECT * FROM training_sections ORDER BY sort_order ASC, id ASC').all(),
          ]);
          return jsonResponse(
            {
              ok: true,
              courses: results.map(mapTrainingCourse),
              sections: sectionRows.map(mapTrainingSection),
            },
            200,
            corsHeaders
          );
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to create training courses.' }, 403, corsHeaders);
          }

          const ct = request.headers.get('content-type') || '';
          let title = '';
          let category = 'dg-transport';
          let badgeLabel = 'COURSE SYLLABUS PDF';
          let pdfUrl = '';
          let sortOrder = 0;

          if (ct.includes('multipart/form-data')) {
            const fd = await request.formData();
            title = String(fd.get('title') || '').trim();
            category = normalizeTrainingCategory(fd.get('category'));
            badgeLabel = String(fd.get('badge_label') || 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
            sortOrder = Number.isFinite(Number(fd.get('sort_order'))) ? Number(fd.get('sort_order')) : 0;
            const pdfFile = fd.get('pdfFile');
            pdfUrl =
              pdfFile && typeof pdfFile === 'object' && pdfFile.size > 0
                ? (await storeUploadedFile(env, request, pdfFile, 'pdfs', '.pdf')).url
                : String(fd.get('pdf_url') || '').trim();
          } else {
            const body = await readJsonBody(request);
            title = String(body.title || '').trim();
            category = normalizeTrainingCategory(body.category);
            badgeLabel = String(body.badge_label || 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
            sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
            pdfUrl = String(body.pdf_url || body.pdf || '').trim();
          }

          if (!title) {
            return jsonResponse({ ok: false, error: 'Course title is required.' }, 400, corsHeaders);
          }
          if (!pdfUrl) {
            return jsonResponse({ ok: false, error: 'Course Syllabus PDF (URL or uploaded file) is required.' }, 400, corsHeaders);
          }
          if (!sortOrder || sortOrder <= 0) {
            const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM training_courses').first();
            sortOrder = Number(maxRow?.m || 0) + 1;
          }

          const nowIso = new Date().toISOString();
          const res = await db
            .prepare(
              'INSERT INTO training_courses (title, category, badge_label, pdf_url, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(title, category, badgeLabel, pdfUrl, sortOrder, nowIso, nowIso)
            .run();
          const created = await db.prepare('SELECT * FROM training_courses WHERE id = ?').bind(res.meta.last_row_id).first();
          return jsonResponse({ ok: true, course: mapTrainingCourse(created) }, 201, corsHeaders);
        }
      }

      const trainingCourseMatch = pathname.match(/^\/api\/training\/courses\/(\d+)$/);
      if (trainingCourseMatch) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const id = Number(trainingCourseMatch[1]);

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit training courses.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM training_courses WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Training course not found.' }, 404, corsHeaders);

          const ct = request.headers.get('content-type') || '';
          let title = existing.title;
          let category = normalizeTrainingCategory(existing.category);
          let badgeLabel = existing.badge_label || 'COURSE SYLLABUS PDF';
          let pdfUrl = existing.pdf_url;
          let sortOrder = Number(existing.sort_order || 0);

          if (ct.includes('multipart/form-data')) {
            const fd = await request.formData();
            title = String(fd.get('title') ?? existing.title).trim();
            category = normalizeTrainingCategory(fd.get('category') ?? existing.category);
            badgeLabel = String(fd.get('badge_label') ?? existing.badge_label ?? 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
            sortOrder = fd.get('sort_order') !== null && fd.get('sort_order') !== '' ? Number(fd.get('sort_order')) || 0 : sortOrder;
            const pdfFile = fd.get('pdfFile');
            if (pdfFile && typeof pdfFile === 'object' && pdfFile.size > 0) {
              pdfUrl = (await storeUploadedFile(env, request, pdfFile, 'pdfs', '.pdf')).url;
            } else if (fd.get('pdf_url') !== null) {
              pdfUrl = String(fd.get('pdf_url') || '').trim() || existing.pdf_url;
            }
          } else {
            const body = await readJsonBody(request);
            title = String(body.title ?? existing.title).trim();
            category = normalizeTrainingCategory(body.category ?? existing.category);
            badgeLabel = String(body.badge_label ?? existing.badge_label ?? 'COURSE SYLLABUS PDF').trim() || 'COURSE SYLLABUS PDF';
            sortOrder = body.sort_order !== undefined && body.sort_order !== '' ? Number(body.sort_order) || 0 : sortOrder;
            pdfUrl = String(body.pdf_url ?? body.pdf ?? existing.pdf_url).trim();
          }

          if (!title) return jsonResponse({ ok: false, error: 'Course title is required.' }, 400, corsHeaders);
          if (!pdfUrl) return jsonResponse({ ok: false, error: 'Course Syllabus PDF is required.' }, 400, corsHeaders);

          const nowIso = new Date().toISOString();
          await db
            .prepare(
              'UPDATE training_courses SET title = ?, category = ?, badge_label = ?, pdf_url = ?, sort_order = ?, updated_at = ? WHERE id = ?'
            )
            .bind(title, category, badgeLabel, pdfUrl, sortOrder, nowIso, id)
            .run();
          const updated = await db.prepare('SELECT * FROM training_courses WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, course: mapTrainingCourse(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete training courses.' }, 403, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM training_courses WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'Training course not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // -------------------- ADMIN AUTH --------------------
      if (method === 'POST' && pathname === '/api/admin/login') {
        const body = await readJsonBody(request);
        const login = String(body.username || '').trim();
        const password = String(body.password || '');
        const remember = Boolean(body.remember);

        const user = await db
          .prepare('SELECT * FROM admin_users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1')
          .bind(login, login)
          .first();

        if (!user || !(await verifyPassword(password, user.password_hash))) {
          return jsonResponse({ ok: false, error: 'Invalid username/email or password.' }, 401, corsHeaders);
        }
        if (user.status !== 'Active') {
          return jsonResponse({ ok: false, error: 'This user account is currently Inactive.' }, 403, corsHeaders);
        }

        const token = generateAuthToken();
        const ttlMs = remember ? TOKEN_TTL_REMEMBER_MS : TOKEN_TTL_SESSION_MS;
        const nowIso = new Date().toISOString();
        const expiresIso = new Date(Date.now() + ttlMs).toISOString();

        await db
          .prepare(
            'UPDATE admin_users SET last_login_at = ?, auth_token = ?, token_expires_at = ?, updated_at = ? WHERE id = ?'
          )
          .bind(nowIso, token, expiresIso, nowIso, user.id)
          .run();

        const fresh = await db.prepare('SELECT * FROM admin_users WHERE id = ?').bind(user.id).first();
        return jsonResponse(
          {
            ok: true,
            token,
            expires_at: expiresIso,
            remember,
            user: mapUser(fresh),
          },
          200,
          corsHeaders
        );
      }

      if (method === 'GET' && pathname === '/api/admin/me') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        return jsonResponse(
          {
            ok: true,
            user: mapUser(auth.user),
            expires_at: auth.user.token_expires_at || null,
          },
          200,
          corsHeaders
        );
      }

      if (method === 'POST' && pathname === '/api/admin/logout') {
        const body = await readJsonBody(request);
        const token = extractAuthToken(request, body);
        if (token) {
          await db
            .prepare('UPDATE admin_users SET auth_token = NULL, token_expires_at = NULL WHERE auth_token = ?')
            .bind(token)
            .run();
        }
        return jsonResponse({ ok: true, message: 'Signed out and token removed.' }, 200, corsHeaders);
      }

      // Forgot Password Step 1
      if (method === 'POST' && pathname === '/api/admin/forgot-password') {
        const body = await readJsonBody(request);
        const email = String(body.email || '').trim().toLowerCase();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse(
            { ok: false, error: 'Please enter a valid email address (usernames are not accepted).' },
            400,
            corsHeaders
          );
        }
        const user = await db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1').bind(email).first();
        if (!user) {
          return jsonResponse({ ok: false, error: 'No admin account found with that email address.' }, 404, corsHeaders);
        }
        if (user.status !== 'Active') {
          return jsonResponse({ ok: false, error: 'This account is Inactive. Contact an administrator.' }, 403, corsHeaders);
        }

        const settings = await getEmailSettings(env);
        const targetEmail = user.email.trim().toLowerCase();
        const smtpReady = hasSmtpConfig(settings);
        const resendReady = isValidResendKey(settings.resend_api_key);
        const activeProvider =
          settings.provider === 'smtp' && smtpReady
            ? 'smtp'
            : settings.provider === 'resend' && resendReady
              ? 'resend'
              : smtpReady
                ? 'smtp'
                : resendReady
                  ? 'resend'
                  : '';

        if (!activeProvider) {
          return jsonResponse(
            {
              ok: false,
              needs_smtp_setup: true,
              error:
                'No live Email API is configured yet. Sign in as Admin -> Settings -> Email API and configure Gmail SMTP (host, Gmail, 16-char Google App Password) or a valid Resend API key (starts with re_).',
            },
            503,
            corsHeaders
          );
        }

        const code = generateSixDigitCode();
        const codeHash = await hashPassword(code);
        const expiresIso = new Date(Date.now() + 10 * 60 * 1000).toISOString();
        const nowIso = new Date().toISOString();

        const subject = `ShipMate Admin Verification Code: ${code}`;
        const textBody = [
          `Hello ${user.full_name},`,
          '',
          'We received a request to reset your ShipMate Admin Portal password.',
          '',
          `Your 6-digit verification code is: ${code}`,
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
            <p style="font-size: 13px; color: #475569;">This code expires in <strong>10 minutes</strong>.</p>
          </div>
        `;

        const delivery = await dispatchRealEmail({ ...settings, provider: activeProvider }, {
          to: targetEmail,
          replyTo: targetEmail,
          subject,
          text: textBody,
          html: htmlBody,
        });

        if (delivery.status !== 'Sent via SMTP' && delivery.status !== 'Sent via Resend API') {
          return jsonResponse(
            { ok: false, error: `Failed to send verification code to ${targetEmail}: ${delivery.note}` },
            502,
            corsHeaders
          );
        }

        await db
          .prepare('UPDATE password_reset_codes SET used_at = ? WHERE user_id = ? AND used_at IS NULL')
          .bind(nowIso, user.id)
          .run();
        await db
          .prepare('INSERT INTO password_reset_codes (user_id, target_email, code_hash, expires_at) VALUES (?, ?, ?, ?)')
          .bind(user.id, targetEmail, codeHash, expiresIso)
          .run();

        return jsonResponse(
          {
            ok: true,
            masked_email: maskEmailAddress(targetEmail),
            target_email: targetEmail,
            expires_in_minutes: 10,
            delivery_status: delivery.status,
            delivery_note: delivery.note,
            sent_via_api: true,
            gmail_inbox_url: `https://mail.google.com/mail/u/0/#search/${encodeURIComponent('"ShipMate Admin Verification Code"')}`,
          },
          200,
          corsHeaders
        );
      }

      // Forgot Password Step 2
      if (method === 'POST' && pathname === '/api/admin/verify-reset-code') {
        const body = await readJsonBody(request);
        const email = String(body.email || '').trim().toLowerCase();
        const code = String(body.code || '').trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse({ ok: false, error: 'Please provide the valid email address used to request the code.' }, 400, corsHeaders);
        }
        if (!/^\d{6}$/.test(code)) {
          return jsonResponse({ ok: false, error: 'Please enter the 6-digit verification code.' }, 400, corsHeaders);
        }
        const user = await db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1').bind(email).first();
        if (!user) {
          return jsonResponse({ ok: false, error: 'No admin account found with that email address.' }, 404, corsHeaders);
        }
        const record = await db
          .prepare(
            'SELECT * FROM password_reset_codes WHERE user_id = ? AND LOWER(target_email) = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1'
          )
          .bind(user.id, email)
          .first();

        if (!record) {
          return jsonResponse({ ok: false, error: 'No active verification code found for this email. Please request a new code.' }, 400, corsHeaders);
        }
        if (new Date(record.expires_at).getTime() < Date.now()) {
          return jsonResponse({ ok: false, error: 'Verification code has expired. Please request a new code.' }, 400, corsHeaders);
        }
        if (Number(record.attempts) >= 5) {
          return jsonResponse({ ok: false, error: 'Too many invalid attempts. Please request a new code.' }, 429, corsHeaders);
        }

        const valid = await verifyPassword(code, record.code_hash);
        if (!valid) {
          const nextAttempts = Number(record.attempts) + 1;
          await db.prepare('UPDATE password_reset_codes SET attempts = ? WHERE id = ?').bind(nextAttempts, record.id).run();
          const left = Math.max(0, 5 - nextAttempts);
          return jsonResponse(
            {
              ok: false,
              error: left > 0 ? `Invalid verification code (${left} attempt${left === 1 ? '' : 's'} left).` : 'Too many invalid attempts. Request a new code.',
            },
            400,
            corsHeaders
          );
        }

        return jsonResponse(
          {
            ok: true,
            verified: true,
            email: user.email,
            masked_email: maskEmailAddress(record.target_email),
          },
          200,
          corsHeaders
        );
      }

      // Forgot Password Step 3
      if (method === 'POST' && pathname === '/api/admin/reset-password') {
        const body = await readJsonBody(request);
        const email = String(body.email || '').trim().toLowerCase();
        const code = String(body.code || '').trim();
        const newPassword = String(body.newPassword || body.password || '');
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
          return jsonResponse({ ok: false, error: 'Valid email address and 6-digit verification code are required.' }, 400, corsHeaders);
        }
        if (newPassword.length < 6) {
          return jsonResponse({ ok: false, error: 'New password must be at least 6 characters long.' }, 400, corsHeaders);
        }

        const user = await db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1').bind(email).first();
        if (!user) {
          return jsonResponse({ ok: false, error: 'No admin account found with that email address.' }, 404, corsHeaders);
        }
        const record = await db
          .prepare(
            'SELECT * FROM password_reset_codes WHERE user_id = ? AND LOWER(target_email) = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1'
          )
          .bind(user.id, email)
          .first();

        if (!record || new Date(record.expires_at).getTime() < Date.now() || Number(record.attempts) >= 5) {
          return jsonResponse({ ok: false, error: 'Verification code is invalid or expired. Please request a new code.' }, 400, corsHeaders);
        }
        if (!(await verifyPassword(code, record.code_hash))) {
          await db.prepare('UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = ?').bind(record.id).run();
          return jsonResponse({ ok: false, error: 'Invalid verification code.' }, 400, corsHeaders);
        }

        const nowIso = new Date().toISOString();
        const newHash = await hashPassword(newPassword);
        await db
          .prepare('UPDATE admin_users SET password_hash = ?, auth_token = NULL, token_expires_at = NULL, updated_at = ? WHERE id = ?')
          .bind(newHash, nowIso, user.id)
          .run();
        await db.prepare('UPDATE password_reset_codes SET used_at = ? WHERE id = ?').bind(nowIso, record.id).run();

        return jsonResponse(
          {
            ok: true,
            email: user.email,
            message: 'Password updated successfully! You can now sign in with your new password.',
          },
          200,
          corsHeaders
        );
      }

      // -------------------- USERS CRUD --------------------
      if (pathname === '/api/users') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;

        if (method === 'GET') {
          const role = url.searchParams.get('role');
          const search = url.searchParams.get('search');
          const clauses = [];
          const params = [];
          if (role && role !== 'all' && VALID_ROLES.has(role)) {
            clauses.push('role = ?');
            params.push(role);
          }
          if (search && search.trim()) {
            clauses.push('(full_name LIKE ? OR username LIKE ? OR email LIKE ?)');
            const like = `%${search.trim()}%`;
            params.push(like, like, like);
          }
          const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
          const { results } = await db.prepare(`SELECT * FROM admin_users ${where} ORDER BY id ASC`).bind(...params).all();
          return jsonResponse({ ok: true, users: results.map(mapUser) }, 200, corsHeaders);
        }

        if (method === 'POST') {
          if (auth.user?.role !== 'Admin') {
            return jsonResponse({ ok: false, error: 'Only Admin users can create accounts.' }, 403, corsHeaders);
          }
          const body = await readJsonBody(request);
          const fullName = String(body.full_name || '').trim();
          const username = String(body.username || '').trim().toLowerCase();
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          const role = VALID_ROLES.has(body.role) ? body.role : 'Editor';
          const status = VALID_STATUSES.has(body.status) ? body.status : 'Active';
          const permissions = normalizePermissions(role, body.permissions);
          const permissionsJson = JSON.stringify(permissions);

          if (!fullName || !username || !email || password.length < 4) {
            return jsonResponse(
              { ok: false, error: 'Full name, username, email, and a password (min 4 chars) are required.' },
              400,
              corsHeaders
            );
          }

          try {
            const hash = await hashPassword(password);
            const res = await db
              .prepare(
                'INSERT INTO admin_users (full_name, username, email, password_hash, role, status, permissions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
              )
              .bind(fullName, username, email, hash, role, status, permissionsJson)
              .run();
            const created = await db.prepare('SELECT * FROM admin_users WHERE id = ?').bind(res.meta.last_row_id).first();
            return jsonResponse({ ok: true, user: mapUser(created) }, 201, corsHeaders);
          } catch (err) {
            if (/UNIQUE constraint failed/i.test(err.message)) {
              return jsonResponse({ ok: false, error: 'Username or email already exists.' }, 409, corsHeaders);
            }
            throw err;
          }
        }
      }

      const userIdMatch = pathname.match(/^\/api\/users\/(\d+)$/);
      if (userIdMatch) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        if (auth.user?.role !== 'Admin') {
          return jsonResponse({ ok: false, error: 'Only Admin users can manage user accounts and permissions.' }, 403, corsHeaders);
        }
        const id = Number(userIdMatch[1]);

        if (method === 'PUT') {
          const existing = await db.prepare('SELECT * FROM admin_users WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'User not found.' }, 404, corsHeaders);

          const body = await readJsonBody(request);
          const fullName = String(body.full_name ?? existing.full_name).trim();
          const username = String(body.username ?? existing.username).trim().toLowerCase();
          const email = String(body.email ?? existing.email).trim().toLowerCase();
          const role = VALID_ROLES.has(body.role) ? body.role : existing.role;
          const status = VALID_STATUSES.has(body.status) ? body.status : existing.status;
          const permissions = normalizePermissions(
            role,
            body.permissions !== undefined ? body.permissions : resolveUserPermissions({ ...existing, role })
          );
          const permissionsJson = JSON.stringify(permissions);
          const newPass = String(body.password || '');
          const passwordHash = newPass.length >= 4 ? await hashPassword(newPass) : existing.password_hash;
          const nowIso = new Date().toISOString();

          try {
            if (status === 'Inactive') {
              await db
                .prepare(
                  'UPDATE admin_users SET full_name = ?, username = ?, email = ?, password_hash = ?, role = ?, status = ?, permissions_json = ?, auth_token = NULL, token_expires_at = NULL, updated_at = ? WHERE id = ?'
                )
                .bind(fullName, username, email, passwordHash, role, status, permissionsJson, nowIso, id)
                .run();
            } else {
              await db
                .prepare(
                  'UPDATE admin_users SET full_name = ?, username = ?, email = ?, password_hash = ?, role = ?, status = ?, permissions_json = ?, updated_at = ? WHERE id = ?'
                )
                .bind(fullName, username, email, passwordHash, role, status, permissionsJson, nowIso, id)
                .run();
            }
            const updated = await db.prepare('SELECT * FROM admin_users WHERE id = ?').bind(id).first();
            return jsonResponse({ ok: true, user: mapUser(updated) }, 200, corsHeaders);
          } catch (err) {
            if (/UNIQUE constraint failed/i.test(err.message)) {
              return jsonResponse({ ok: false, error: 'Username or email already exists.' }, 409, corsHeaders);
            }
            throw err;
          }
        }

        if (method === 'DELETE') {
          const countRow = await db.prepare('SELECT COUNT(*) AS total FROM admin_users').first();
          if (Number(countRow?.total || 0) <= 1) {
            return jsonResponse({ ok: false, error: 'Cannot delete the last remaining user.' }, 400, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM admin_users WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'User not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // -------------------- LIBRARY FORMS CRUD --------------------
      // -------------------- CATEGORIES CRUD --------------------
      if (pathname === '/api/categories') {
        if (method === 'GET') {
          const scope = url.searchParams.get('scope');
          const rows =
            scope === 'library' || scope === 'blog'
              ? (
                  await db
                    .prepare('SELECT * FROM categories WHERE scope = ? ORDER BY id DESC')
                    .bind(scope)
                    .all()
                ).results
              : (await db.prepare('SELECT * FROM categories ORDER BY scope ASC, id DESC').all()).results;
          const mapped = rows.map(mapCategory);
          return jsonResponse(
            {
              ok: true,
              categories: mapped,
              library: mapped.filter((c) => c.scope === 'library'),
              blog: mapped.filter((c) => c.scope === 'blog'),
            },
            200,
            corsHeaders
          );
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to create categories.' }, 403, corsHeaders);
          }
          const body = await readJsonBody(request);
          const scope = body.scope === 'blog' ? 'blog' : body.scope === 'library' ? 'library' : '';
          const label = String(body.label || '').trim();
          const slug = normalizeCategorySlug(body.slug || label);
          const shortLabel = String(body.short_label || body.short || '').trim() || label.split(/[\s/]+/)[0].slice(0, 12);

          if (!scope) {
            return jsonResponse({ ok: false, error: 'Category scope must be "library" or "blog".' }, 400, corsHeaders);
          }
          if (!label || !slug) {
            return jsonResponse({ ok: false, error: 'Category name is required.' }, 400, corsHeaders);
          }

          const existing = await db
            .prepare('SELECT * FROM categories WHERE scope = ? AND slug = ? LIMIT 1')
            .bind(scope, slug)
            .first();
          if (existing) {
            return jsonResponse({ ok: false, error: `Category "${existing.label}" already exists.` }, 409, corsHeaders);
          }

          const maxRow = await db
            .prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM categories WHERE scope = ?')
            .bind(scope)
            .first();
          const nextOrder = Number(maxRow?.max_order || 0) + 1;

          const res = await db
            .prepare('INSERT INTO categories (scope, slug, label, short_label, sort_order) VALUES (?, ?, ?, ?, ?)')
            .bind(scope, slug, label, shortLabel, nextOrder)
            .run();
          const created = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(res.meta.last_row_id).first();
          return jsonResponse({ ok: true, category: mapCategory(created) }, 201, corsHeaders);
        }
      }

      const categoryIdMatch = pathname.match(/^\/api\/categories\/(\d+)$/);
      if (categoryIdMatch && method === 'DELETE') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        if (!hasUserPermission(auth.user, 'delete')) {
          return jsonResponse({ ok: false, error: 'You do not have permission to delete categories.' }, 403, corsHeaders);
        }
        const id = Number(categoryIdMatch[1]);
        const existing = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ ok: false, error: 'Category not found.' }, 404, corsHeaders);

        const usageTable = existing.scope === 'library' ? 'library_forms' : 'blog_posts';
        const usedRow = await db
          .prepare(`SELECT COUNT(*) AS cnt FROM ${usageTable} WHERE category = ?`)
          .bind(existing.slug)
          .first();
        if (Number(usedRow?.cnt || 0) > 0) {
          return jsonResponse(
            {
              ok: false,
              error: `Cannot delete "${existing.label}" while ${usedRow.cnt} item(s) still use it.`,
            },
            400,
            corsHeaders
          );
        }

        await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
        return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
      }

      // -------------------- LIBRARY FORMS CRUD --------------------
      if (pathname === '/api/library/forms') {
        if (method === 'GET') {
          const category = url.searchParams.get('category');
          const search = url.searchParams.get('search');
          const clauses = [];
          const params = [];
          if (category && category !== 'all') {
            const cleanCat = normalizeCategorySlug(category);
            if (cleanCat) {
              clauses.push('category = ?');
              params.push(cleanCat);
            }
          }
          if (search && search.trim()) {
            clauses.push('(title LIKE ? OR meta LIKE ?)');
            const like = `%${search.trim()}%`;
            params.push(like, like);
          }
          const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
          const { results } = await db
            .prepare(`SELECT * FROM library_forms ${where} ORDER BY id DESC`)
            .bind(...params)
            .all();
          return jsonResponse({ ok: true, forms: results.map(mapForm) }, 200, corsHeaders);
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to create forms.' }, 403, corsHeaders);
          }

          const ct = request.headers.get('content-type') || '';
          let title = '';
          let category = 'ground';
          let meta = '';
          let sortOrder = 0;
          let imageUrl = '';
          let pdfUrl = '';

          if (ct.includes('multipart/form-data')) {
            const fd = await request.formData();
            title = String(fd.get('title') || '').trim();
            category = String(fd.get('category') || 'ground').trim();
            meta = String(fd.get('meta') || '').trim();
            sortOrder = Number.isFinite(Number(fd.get('sort_order'))) ? Number(fd.get('sort_order')) : 0;
            const imgFile = fd.get('imageFile');
            const pdfFile = fd.get('pdfFile');
            imageUrl =
              imgFile && typeof imgFile === 'object' && imgFile.size > 0
                ? (await storeUploadedFile(env, request, imgFile, 'images', '.jpg')).url
                : String(fd.get('image_url') || '').trim();
            pdfUrl =
              pdfFile && typeof pdfFile === 'object' && pdfFile.size > 0
                ? (await storeUploadedFile(env, request, pdfFile, 'pdfs', '.pdf')).url
                : String(fd.get('pdf_url') || '').trim();
          } else {
            const body = await readJsonBody(request);
            title = String(body.title || '').trim();
            category = String(body.category || 'ground').trim();
            meta = String(body.meta || '').trim();
            sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
            imageUrl = String(body.image_url || '').trim();
            pdfUrl = String(body.pdf_url || '').trim();
          }

          category = normalizeCategorySlug(category);
          if (!title || !meta) {
            return jsonResponse({ ok: false, error: 'Title and regulatory subtitle (meta) are required.' }, 400, corsHeaders);
          }
          if (!category) {
            return jsonResponse({ ok: false, error: 'Valid form category is required.' }, 400, corsHeaders);
          }
          if (!imageUrl || !pdfUrl) {
            return jsonResponse({ ok: false, error: 'Both preview image (file or URL) and PDF (file or URL) are required.' }, 400, corsHeaders);
          }

          const res = await db
            .prepare('INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
            .bind(title, category, meta, imageUrl, pdfUrl, sortOrder)
            .run();
          const created = await db.prepare('SELECT * FROM library_forms WHERE id = ?').bind(res.meta.last_row_id).first();
          return jsonResponse({ ok: true, form: mapForm(created) }, 201, corsHeaders);
        }
      }

      if (method === 'POST' && pathname === '/api/library/forms/seed') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const { results: existing } = await db.prepare('SELECT title FROM library_forms').all();
        const existingSet = new Set(existing.map((r) => String(r.title || '').toLowerCase()));
        const toInsert = SEED_FORMS.filter((f) => !existingSet.has(f[0].toLowerCase()));
        if (toInsert.length > 0) {
          await db.batch(
            toInsert.map((f) =>
              db
                .prepare('INSERT INTO library_forms (title, category, meta, image_url, pdf_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
                .bind(...f)
            )
          );
        }
        const { results: rows } = await db.prepare('SELECT * FROM library_forms ORDER BY id DESC').all();
        return jsonResponse({ ok: true, inserted: toInsert.length, forms: rows.map(mapForm) }, 200, corsHeaders);
      }

      const formIdMatch = pathname.match(/^\/api\/library\/forms\/(\d+)$/);
      if (formIdMatch) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const id = Number(formIdMatch[1]);

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit forms.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM library_forms WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Form not found.' }, 404, corsHeaders);

          const ct = request.headers.get('content-type') || '';
          let title = existing.title;
          let category = existing.category;
          let meta = existing.meta;
          let sortOrder = existing.sort_order;
          let imageUrl = existing.image_url;
          let pdfUrl = existing.pdf_url;

          if (ct.includes('multipart/form-data')) {
            const fd = await request.formData();
            title = String(fd.get('title') ?? existing.title).trim();
            category = String(fd.get('category') ?? existing.category).trim();
            meta = String(fd.get('meta') ?? existing.meta).trim();
            const rawOrder = fd.get('sort_order');
            if (rawOrder !== null && rawOrder !== '') sortOrder = Number(rawOrder);
            const imgFile = fd.get('imageFile');
            const pdfFile = fd.get('pdfFile');
            imageUrl =
              imgFile && typeof imgFile === 'object' && imgFile.size > 0
                ? (await storeUploadedFile(env, request, imgFile, 'images', '.jpg')).url
                : String(fd.get('image_url') || existing.image_url).trim();
            pdfUrl =
              pdfFile && typeof pdfFile === 'object' && pdfFile.size > 0
                ? (await storeUploadedFile(env, request, pdfFile, 'pdfs', '.pdf')).url
                : String(fd.get('pdf_url') || existing.pdf_url).trim();
          } else {
            const body = await readJsonBody(request);
            title = String(body.title ?? existing.title).trim();
            category = String(body.category ?? existing.category).trim();
            meta = String(body.meta ?? existing.meta).trim();
            if (body.sort_order !== undefined && body.sort_order !== '') sortOrder = Number(body.sort_order);
            imageUrl = String(body.image_url || existing.image_url).trim();
            pdfUrl = String(body.pdf_url || existing.pdf_url).trim();
          }

          category = normalizeCategorySlug(category);
          if (!title || !meta || !category) {
            return jsonResponse({ ok: false, error: 'Valid title, category, and subtitle are required.' }, 400, corsHeaders);
          }

          await db
            .prepare(
              'UPDATE library_forms SET title = ?, category = ?, meta = ?, image_url = ?, pdf_url = ?, sort_order = ?, updated_at = ? WHERE id = ?'
            )
            .bind(title, category, meta, imageUrl, pdfUrl, sortOrder, new Date().toISOString(), id)
            .run();
          const updated = await db.prepare('SELECT * FROM library_forms WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, form: mapForm(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete forms.' }, 403, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM library_forms WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'Form not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // -------------------- INLINE UPLOADS --------------------
      if (method === 'POST' && pathname === '/api/uploads/image') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const fd = await request.formData();
        const file = fd.get('imageFile');
        if (!file || typeof file !== 'object' || file.size === 0) {
          return jsonResponse({ ok: false, error: 'No image file provided.' }, 400, corsHeaders);
        }
        const saved = await storeUploadedFile(env, request, file, 'images', '.jpg');
        return jsonResponse({ ok: true, url: saved.url, filename: saved.filename }, 201, corsHeaders);
      }

      if (method === 'POST' && pathname === '/api/uploads/video') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const fd = await request.formData();
        const file = fd.get('videoFile');
        if (!file || typeof file !== 'object' || file.size === 0) {
          return jsonResponse({ ok: false, error: 'No video file provided.' }, 400, corsHeaders);
        }
        const saved = await storeUploadedFile(env, request, file, 'videos', '.mp4');
        return jsonResponse(
          { ok: true, url: saved.url, filename: saved.filename, mimeType: saved.contentType },
          201,
          corsHeaders
        );
      }

      // -------------------- BLOG POSTS CRUD --------------------
      if (pathname === '/api/blog/posts') {
        if (method === 'GET') {
          const category = url.searchParams.get('category');
          const search = url.searchParams.get('search');
          const clauses = [];
          const params = [];
          if (category && category !== 'all') {
            const cleanCat = normalizeCategorySlug(category);
            if (cleanCat) {
              clauses.push('category = ?');
              params.push(cleanCat);
            }
          }
          if (search && search.trim()) {
            clauses.push('(title LIKE ? OR excerpt LIKE ? OR author LIKE ?)');
            const like = `%${search.trim()}%`;
            params.push(like, like, like);
          }
          const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
          const { results } = await db
            .prepare(`SELECT * FROM blog_posts ${where} ORDER BY id DESC`)
            .bind(...params)
            .all();
          return jsonResponse({ ok: true, posts: results.map(mapBlogPost) }, 200, corsHeaders);
        }

        if (method === 'POST') {
          const auth = await requireAdminAuth(request, env, corsHeaders);
          if (auth.error) return auth.error;
          if (!hasUserPermission(auth.user, 'create')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to create blog posts.' }, 403, corsHeaders);
          }

          const ct = request.headers.get('content-type') || '';
          const getField = ct.includes('multipart/form-data') ? await request.formData() : await readJsonBody(request);
          const readVal = (k) => (getField instanceof FormData ? getField.get(k) : getField[k]);

          const title = String(readVal('title') || '').trim();
          const author = String(readVal('author') || 'Steve Hunt').trim();
          const publishedDate = String(
            readVal('published_date') ||
              new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
          ).trim();
          const rawCat = String(readVal('category') || '');
          const category = normalizeCategorySlug(rawCat) || 'regulations';
          const categoryLabel = await resolveBlogCategoryLabel(db, category, readVal('category_label'));
          const readTime = String(readVal('read_time') || '4 min read').trim();
          const excerpt = sanitizeHtml(String(readVal('excerpt') || '').trim());
          const sourceUrl = String(readVal('source_url') || '').trim();
          const contentText = String(readVal('content_text') || excerpt).trim();
          const imgContain = readVal('img_contain') === 'true' || readVal('img_contain') === '1' || readVal('img_contain') === true ? 1 : 0;

          const imgFile = getField instanceof FormData ? getField.get('imageFile') : null;
          const imageUrl =
            imgFile && typeof imgFile === 'object' && imgFile.size > 0
              ? (await storeUploadedFile(env, request, imgFile, 'images', '.jpg')).url
              : String(readVal('image_url') || '').trim();

          if (!title || !excerpt || !imageUrl) {
            return jsonResponse(
              { ok: false, error: 'Title, excerpt, and featured image (URL or upload) are required.' },
              400,
              corsHeaders
            );
          }

          const baseSlug = slugify(title);
          const existingSlug = await db.prepare('SELECT id FROM blog_posts WHERE slug = ?').bind(baseSlug).first();
          const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
          const blocks = textToBlocks(contentText);

          const res = await db
            .prepare(
              `INSERT INTO blog_posts
               (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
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
              '[]'
            )
            .run();
          const created = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').bind(res.meta.last_row_id).first();
          return jsonResponse({ ok: true, post: mapBlogPost(created) }, 201, corsHeaders);
        }
      }

      if (method === 'POST' && pathname === '/api/blog/posts/seed') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const { results: existing } = await db.prepare('SELECT slug FROM blog_posts').all();
        const slugSet = new Set(existing.map((r) => r.slug));
        const missing = REAL_BLOG_POSTS.filter((p) => !slugSet.has(p.id));
        if (missing.length > 0) {
          await db.batch(
            missing.map((p) => {
              const cat = VALID_BLOG_CATEGORIES[p.category] ? p.category : 'regulations';
              return db
                .prepare(
                  `INSERT OR IGNORE INTO blog_posts
                   (slug, title, published_date, author, category, category_label, read_time, image_url, image_alt, img_contain, source_url, excerpt, blocks_json, links_json)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                )
                .bind(
                  p.id,
                  p.title,
                  p.date,
                  p.author,
                  cat,
                  p.categoryLabel || VALID_BLOG_CATEGORIES[cat] || 'Regulations',
                  p.readTime || '4 min read',
                  p.img,
                  p.imgAlt || p.title,
                  p.imgContain ? 1 : 0,
                  p.sourceUrl || '',
                  p.excerpt,
                  JSON.stringify(p.blocks || []),
                  JSON.stringify(p.links || [])
                );
            })
          );
        }
        const { results: allRows } = await db.prepare('SELECT * FROM blog_posts ORDER BY id DESC').all();
        return jsonResponse({ ok: true, inserted: missing.length, posts: allRows.map(mapBlogPost) }, 200, corsHeaders);
      }

      const postIdMatch = pathname.match(/^\/api\/blog\/posts\/(\d+)$/);
      if (postIdMatch) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const id = Number(postIdMatch[1]);

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to edit blog posts.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Blog post not found.' }, 404, corsHeaders);

          const ct = request.headers.get('content-type') || '';
          const getField = ct.includes('multipart/form-data') ? await request.formData() : await readJsonBody(request);
          const readVal = (k) => (getField instanceof FormData ? getField.get(k) : getField[k]);

          const title = String(readVal('title') ?? existing.title).trim();
          const author = String(readVal('author') ?? existing.author).trim();
          const publishedDate = String(readVal('published_date') ?? existing.published_date).trim();
          const rawCat = String(readVal('category') || '');
          const category = normalizeCategorySlug(rawCat) || existing.category;
          const categoryLabel = await resolveBlogCategoryLabel(db, category, readVal('category_label'));
          const readTime = String(readVal('read_time') ?? existing.read_time).trim();
          const excerpt = sanitizeHtml(String(readVal('excerpt') ?? existing.excerpt).trim());
          const sourceUrl = String(readVal('source_url') ?? existing.source_url ?? '').trim();
          const rawContain = readVal('img_contain');
          const imgContain =
            rawContain !== null && rawContain !== undefined
              ? rawContain === 'true' || rawContain === '1' || rawContain === true
                ? 1
                : 0
              : existing.img_contain;

          const imgFile = getField instanceof FormData ? getField.get('imageFile') : null;
          const imageUrl =
            imgFile && typeof imgFile === 'object' && imgFile.size > 0
              ? (await storeUploadedFile(env, request, imgFile, 'images', '.jpg')).url
              : String(readVal('image_url') || existing.image_url).trim();

          let blocksJson = existing.blocks_json;
          const rawContent = readVal('content_text');
          if (rawContent !== null && rawContent !== undefined) {
            const existingHtml = blocksToHtml(JSON.parse(existing.blocks_json || '[]'));
            if (String(rawContent).trim() !== existingHtml.trim()) {
              blocksJson = JSON.stringify(textToBlocks(rawContent));
            }
          }

          await db
            .prepare(
              `UPDATE blog_posts
               SET title = ?, published_date = ?, author = ?, category = ?, category_label = ?, read_time = ?,
                   image_url = ?, image_alt = ?, img_contain = ?, source_url = ?, excerpt = ?, blocks_json = ?, updated_at = ?
               WHERE id = ?`
            )
            .bind(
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
              blocksJson,
              new Date().toISOString(),
              id
            )
            .run();
          const updated = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, post: mapBlogPost(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete blog posts.' }, 403, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM blog_posts WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'Blog post not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // -------------------- EMAIL SETTINGS --------------------
      if (method === 'GET' && pathname === '/api/settings/email/public') {
        const settings = await getEmailSettings(env);
        return jsonResponse(
          {
            ok: true,
            recipient_email: settings.recipient_email,
            provider: settings.provider,
            auto_redirect: settings.auto_redirect,
          },
          200,
          corsHeaders
        );
      }

      if (pathname === '/api/settings/email') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        if (auth.user?.role !== 'Admin') {
          return jsonResponse({ ok: false, error: 'Only Admin users can manage Email API settings.' }, 403, corsHeaders);
        }

        if (method === 'GET') {
          const settings = await getEmailSettings(env);
          return jsonResponse({ ok: true, settings }, 200, corsHeaders);
        }

        if (method === 'PUT') {
          const body = await readJsonBody(request);
          const existing = await getEmailSettings(env);
          const recipientEmail = String(body.recipient_email ?? existing.recipient_email).trim();
          const provider = VALID_EMAIL_PROVIDERS.has(body.provider) ? body.provider : existing.provider;
          const smtpHost = String(body.smtp_host ?? existing.smtp_host).trim();
          const smtpPort = Number.isFinite(Number(body.smtp_port)) ? Number(body.smtp_port) : existing.smtp_port;
          const smtpSecure = body.smtp_secure !== undefined ? (body.smtp_secure ? 1 : 0) : existing.smtp_secure ? 1 : 0;
          const smtpUser = String(body.smtp_user ?? existing.smtp_user).trim();
          const smtpPass =
            body.smtp_pass !== undefined && String(body.smtp_pass).trim() !== ''
              ? String(body.smtp_pass)
              : existing.smtp_pass;
          const fromEmail = String(body.from_email ?? existing.from_email).trim();
          const resendApiKey =
            body.resend_api_key !== undefined && String(body.resend_api_key).trim() !== ''
              ? String(body.resend_api_key).trim().replace(/^Bearer\s+/i, '')
              : existing.resend_api_key;
          const autoRedirect =
            body.auto_redirect !== undefined ? (body.auto_redirect ? 1 : 0) : existing.auto_redirect ? 1 : 0;

          if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
            return jsonResponse({ ok: false, error: 'Please enter a valid recipient email address.' }, 400, corsHeaders);
          }
          if (provider === 'resend' && resendApiKey && !/^re_[A-Za-z0-9_-]{10,}$/.test(resendApiKey)) {
            return jsonResponse(
              {
                ok: false,
                error:
                  'Invalid Resend API Key format. Paste your real API key starting with "re_" from resend.com/api-keys (not a URL).',
              },
              400,
              corsHeaders
            );
          }

          await db
            .prepare(
              `UPDATE email_settings
               SET recipient_email = ?, provider = ?, smtp_host = ?, smtp_port = ?, smtp_secure = ?,
                   smtp_user = ?, smtp_pass = ?, from_email = ?, resend_api_key = ?, auto_redirect = ?, updated_at = ?
               WHERE id = 1`
            )
            .bind(
              recipientEmail,
              provider,
              smtpHost,
              smtpPort,
              smtpSecure,
              smtpUser,
              smtpPass,
              fromEmail,
              resendApiKey,
              autoRedirect,
              new Date().toISOString()
            )
            .run();
          const updated = await getEmailSettings(env);
          return jsonResponse({ ok: true, settings: updated }, 200, corsHeaders);
        }
      }

      if (method === 'POST' && pathname === '/api/settings/email/test') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        if (auth.user?.role !== 'Admin') {
          return jsonResponse({ ok: false, error: 'Only Admin users can test Email API settings.' }, 403, corsHeaders);
        }
        const body = await readJsonBody(request);
        const settings = await getEmailSettings(env);
        const to = String(body.to || settings.recipient_email || '').trim();
        if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
          return jsonResponse({ ok: false, error: 'Please save a valid Destination Recipient Email first.' }, 400, corsHeaders);
        }
        const smtpReady = hasSmtpConfig(settings);
        const resendReady = isValidResendKey(settings.resend_api_key);
        const activeProvider =
          settings.provider === 'smtp' && smtpReady
            ? 'smtp'
            : settings.provider === 'resend' && resendReady
              ? 'resend'
              : smtpReady
                ? 'smtp'
                : resendReady
                  ? 'resend'
                  : '';

        if (!activeProvider) {
          return jsonResponse(
            {
              ok: false,
              error:
                'Configure either Gmail SMTP (Host, Username, 16-char Google App Password) or Resend Email API (key starting with re_), click Save, and test again.',
            },
            400,
            corsHeaders
          );
        }
        const delivery = await dispatchRealEmail({ ...settings, provider: activeProvider }, {
          to,
          replyTo: to,
          subject: 'ShipMate Admin — Production Email Test Successful',
          text: `Hello,\n\nYour ShipMate Admin production email delivery (${activeProvider.toUpperCase()}) is connected and delivering to ${to}.\n`,
          html: `<div style="font-family: Arial, sans-serif; color: #0f172a;"><h2 style="color:#0e7a3e;">Production Email API Connected!</h2><p>Your ShipMate Admin email delivery (<strong>${activeProvider.toUpperCase()}</strong>) is live and delivering directly to <strong>${escapeHtmlBasic(to)}</strong>.</p></div>`,
        });
        if (delivery.status === 'Sent via SMTP' || delivery.status === 'Sent via Resend API') {
          return jsonResponse({ ok: true, deliveryStatus: delivery.status, message: `Test email sent to ${to} (${delivery.status})!` }, 200, corsHeaders);
        }
        return jsonResponse({ ok: false, error: delivery.note || 'Email delivery failed.' }, 502, corsHeaders);
      }

      // -------------------- INQUIRIES (HAZDOX, KITS, CONTACT) --------------------
      if (method === 'POST' && (pathname === '/api/inquiries/hazdox' || pathname === '/api/inquiries/kits' || pathname === '/api/inquiries/contact')) {
        const body = await readJsonBody(request);
        const inquiryType =
          pathname.endsWith('/kits') ? 'kit' : pathname.endsWith('/contact') ? 'contact' : 'hazdox';

        const fullName = String(body.full_name || body.name || '').trim();
        const senderEmail = String(body.sender_email || body.email || '').trim().toLowerCase();
        const modes =
          inquiryType === 'hazdox'
            ? Array.isArray(body.transport_modes)
              ? body.transport_modes.map((m) => String(m).trim()).filter(Boolean)
              : Array.isArray(body.modes)
                ? body.modes.map((m) => String(m).trim()).filter(Boolean)
                : []
            : [];
        const productTier =
          inquiryType === 'kit'
            ? String(body.system || body.product_tier || 'Passenger Safety (Airbags / Pretensioners)').trim().slice(0, 160)
            : inquiryType === 'contact'
              ? String(body.topic || body.product_tier || 'General Inquiry').trim().slice(0, 160)
              : String(body.product_tier || body.products || '1-10').trim().slice(0, 40);
        const message = String(body.notes || body.message || '').trim();

        if (inquiryType === 'contact') {
          if (!fullName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !message) {
            return jsonResponse({ ok: false, error: 'Name, valid Email, and Message are required.' }, 400, corsHeaders);
          }
        } else if (!fullName || !senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
          return jsonResponse(
            {
              ok: false,
              error:
                inquiryType === 'kit'
                  ? 'Contact Name and a valid Email are required.'
                  : 'Full Name and a valid Work Email are required.',
            },
            400,
            corsHeaders
          );
        }

        const settings = await getEmailSettings(env);
        const recipient = settings.recipient_email || env.HAZDOX_RECIPIENT_EMAIL || 'steve@shipmate.com';
        const preLinks = buildInquiryEmailData({
          inquiryType,
          recipient,
          fullName,
          senderEmail,
          modes,
          productTier,
          message,
        });

        const insertRes = await db
          .prepare(
            `INSERT INTO hazdox_inquiries
             (inquiry_type, full_name, sender_email, recipient_email, subject, transport_modes_json, product_tier, message, email_delivery_status, email_delivery_note, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`
          )
          .bind(
            inquiryType,
            fullName,
            senderEmail,
            recipient,
            preLinks.subject,
            JSON.stringify(modes),
            productTier,
            message,
            'Email Redirect Ready',
            `Prepared real email redirect to ${recipient}`
          )
          .run();

        const inquiryId = insertRes.meta.last_row_id;
        const emailData = buildInquiryEmailData({
          inquiryType,
          recipient,
          fullName,
          senderEmail,
          modes,
          productTier,
          message,
          inquiryId,
        });

        const headingColor = inquiryType === 'kit' ? '#0b1f3a' : inquiryType === 'contact' ? '#a61b29' : '#0e7a3e';
        const headingTitle =
          inquiryType === 'kit'
            ? `New Kit Order &amp; Quote Request #${inquiryId}`
            : inquiryType === 'contact'
              ? `New Contact Message #${inquiryId}`
              : `New HazDox™ Inquiry #${inquiryId}`;

        const htmlBody = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
            <h2 style="color: ${headingColor};">${headingTitle}</h2>
            <p><strong>Name:</strong> ${escapeHtmlBasic(fullName)}</p>
            <p><strong>Email:</strong> <a href="mailto:${escapeHtmlAttr(senderEmail)}">${escapeHtmlBasic(senderEmail)}</a></p>
            ${modes.length ? `<p><strong>Transport Modes:</strong> ${escapeHtmlBasic(modes.join(', '))}</p>` : ''}
            <p><strong>Category / Tier:</strong> ${escapeHtmlBasic(productTier)}</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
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

        await db
          .prepare('UPDATE hazdox_inquiries SET subject = ?, email_delivery_status = ?, email_delivery_note = ?, updated_at = ? WHERE id = ?')
          .bind(emailData.subject, delivery.status, delivery.note, new Date().toISOString(), inquiryId)
          .run();

        const created = await db.prepare('SELECT * FROM hazdox_inquiries WHERE id = ?').bind(inquiryId).first();
        return jsonResponse(
          {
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
          },
          201,
          corsHeaders
        );
      }

      if (method === 'GET' && pathname === '/api/inquiries/hazdox') {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const status = url.searchParams.get('status');
        const search = url.searchParams.get('search');
        const clauses = [];
        const params = [];
        if (status && status !== 'all' && VALID_INQUIRY_STATUSES.has(status)) {
          clauses.push('status = ?');
          params.push(status);
        }
        if (search && search.trim()) {
          clauses.push('(full_name LIKE ? OR sender_email LIKE ? OR message LIKE ? OR product_tier LIKE ?)');
          const like = `%${search.trim()}%`;
          params.push(like, like, like, like);
        }
        const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        const { results } = await db
          .prepare(`SELECT * FROM hazdox_inquiries ${where} ORDER BY id DESC`)
          .bind(...params)
          .all();
        return jsonResponse({ ok: true, inquiries: results.map(mapInquiry) }, 200, corsHeaders);
      }

      const inquiryIdMatch = pathname.match(/^\/api\/inquiries\/hazdox\/(\d+)$/);
      if (inquiryIdMatch) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        const id = Number(inquiryIdMatch[1]);

        if (method === 'PUT') {
          if (!hasUserPermission(auth.user, 'edit')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to update inquiry status.' }, 403, corsHeaders);
          }
          const existing = await db.prepare('SELECT * FROM hazdox_inquiries WHERE id = ?').bind(id).first();
          if (!existing) return jsonResponse({ ok: false, error: 'Inquiry not found.' }, 404, corsHeaders);
          const body = await readJsonBody(request);
          const nextStatus = VALID_INQUIRY_STATUSES.has(body.status) ? body.status : existing.status;
          await db
            .prepare('UPDATE hazdox_inquiries SET status = ?, updated_at = ? WHERE id = ?')
            .bind(nextStatus, new Date().toISOString(), id)
            .run();
          const updated = await db.prepare('SELECT * FROM hazdox_inquiries WHERE id = ?').bind(id).first();
          return jsonResponse({ ok: true, inquiry: mapInquiry(updated) }, 200, corsHeaders);
        }

        if (method === 'DELETE') {
          if (!hasUserPermission(auth.user, 'delete')) {
            return jsonResponse({ ok: false, error: 'You do not have permission to delete inquiries.' }, 403, corsHeaders);
          }
          const res = await db.prepare('DELETE FROM hazdox_inquiries WHERE id = ?').bind(id).run();
          if (!res.meta.changes) return jsonResponse({ ok: false, error: 'Inquiry not found.' }, 404, corsHeaders);
          return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
        }
      }

      // ==================== DATABASE BACKUP & RESTORE ====================
      if (pathname.startsWith('/api/database/')) {
        const auth = await requireAdminAuth(request, env, corsHeaders);
        if (auth.error) return auth.error;
        if (auth.user?.role !== 'Admin') {
          return jsonResponse({ ok: false, error: 'Only Admin users can manage database backups and restores.' }, 403, corsHeaders);
        }

        const BACKUP_TABLES = ['admin_users', 'categories', 'library_forms', 'blog_posts', 'client_industries', 'sample_clients', 'training_sections', 'training_courses', 'email_settings', 'hazdox_inquiries'];
        const ALLOWED_BACKUP_TABLE_SET = new Set(BACKUP_TABLES);

        const escapeSqliteLiteral = (value) => {
          if (value === null || value === undefined) return 'NULL';
          if (typeof value === 'boolean') return value ? '1' : '0';
          if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
          const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
          return `'${str.replace(/'/g, "''")}'`;
        };

        const formatBackupFilename = (date = new Date()) => {
          const pad = (n) => String(n).padStart(2, '0');
          return `shipmate-db-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.sql`;
        };

        const generateBackupDump = async () => {
          const now = new Date();
          const filename = formatBackupFilename(now);
          const lines = [
            '-- ============================================================================',
            '-- ShipMate, Inc. Database Backup (shipmate_db)',
            `-- Generated at: ${now.toISOString()}`,
            '-- ============================================================================',
            'PRAGMA foreign_keys = OFF;',
            '',
          ];
          const counts = {};

          for (const table of BACKUP_TABLES) {
            const schemaRow = await db
              .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?")
              .bind(table)
              .first();
            const { results: rows = [] } = await db.prepare(`SELECT * FROM ${table}`).all();
            counts[table] = rows.length;

            lines.push(`-- Table: ${table} (${rows.length} rows)`);
            if (schemaRow?.sql) {
              lines.push(`${String(schemaRow.sql).replace(/^CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ')};`);
            }
            lines.push(`DELETE FROM ${table};`);

            if (rows.length > 0) {
              const columns = Object.keys(rows[0]);
              const colList = columns.map((c) => `"${c}"`).join(', ');
              for (const row of rows) {
                const vals = columns.map((col) => {
                  if (table === 'admin_users' && (col === 'auth_token' || col === 'token_expires_at')) {
                    return 'NULL';
                  }
                  return escapeSqliteLiteral(row[col]);
                });
                lines.push(`INSERT INTO ${table} (${colList}) VALUES (${vals.join(', ')});`);
              }
            }
            lines.push('');
          }

          lines.push('PRAGMA foreign_keys = ON;');
          lines.push('');

          const sql = lines.join('\n');
          const sizeBytes = new TextEncoder().encode(sql).byteLength;
          return { filename, generatedAt: now.toISOString(), counts, sql, sizeBytes };
        };

        const getLiveDatabaseStats = async () => {
          const counts = {};
          for (const table of BACKUP_TABLES) {
            const row = await db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).first();
            counts[table] = Number(row?.cnt || 0);
          }

          let dbSizeBytes = 0;
          try {
            const pcRow = await db.prepare('PRAGMA page_count').first();
            const psRow = await db.prepare('PRAGMA page_size').first();
            const pageCount = Number(pcRow?.page_count || Object.values(pcRow || {})[0] || 0);
            const pageSize = Number(psRow?.page_size || Object.values(psRow || {})[0] || 0);
            if (pageCount > 0 && pageSize > 0) dbSizeBytes = pageCount * pageSize;
          } catch {
            dbSizeBytes = 0;
          }
          if (!dbSizeBytes) {
            const dump = await generateBackupDump();
            dbSizeBytes = dump.sizeBytes;
          }
          return { dbSizeBytes, counts };
        };

        const splitSqlStatements = (rawSql, isMySqlDump) => {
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
              if (isMySqlDump && ch === '\\' && i + 1 < rawSql.length) {
                const esc = rawSql[i + 1];
                if (esc === "'") current += "''";
                else if (esc === '\\') current += '\\';
                else if (esc === 'n') current += '\n';
                else if (esc === 'r') current += '\r';
                else if (esc === 't') current += '\t';
                else if (esc === '0') current += '';
                else current += esc;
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
              if (ch === '"' && next === '"') {
                current += '""';
                i++;
                continue;
              }
              if (ch === '"') inDouble = false;
              current += ch;
              continue;
            }

            if (inBacktick) {
              if (ch === '`') {
                inBacktick = false;
                current += '"';
                continue;
              }
              current += ch;
              continue;
            }

            if (ch === "'") {
              inSingle = true;
              current += ch;
            } else if (ch === '"') {
              inDouble = true;
              current += ch;
            } else if (ch === '`') {
              inBacktick = true;
              current += '"';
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
        };

        const mapBackupRow = (row) => {
          let parsedCounts = {};
          try {
            parsedCounts = JSON.parse(row.counts_json || '{}');
          } catch {
            parsedCounts = {};
          }
          return {
            id: row.id,
            filename: row.filename,
            size_bytes: Number(row.size_bytes || 0),
            counts: parsedCounts,
            created_by: row.created_by || '',
            created_at: row.created_at,
          };
        };

        // GET /api/database/backup (direct SQL export for Download Backup)
        if (method === 'GET' && pathname === '/api/database/backup') {
          const dump = await generateBackupDump();
          return jsonResponse(
            {
              ok: true,
              filename: dump.filename,
              generatedAt: dump.generatedAt,
              size_bytes: dump.sizeBytes,
              counts: dump.counts,
              sql: dump.sql,
            },
            200,
            corsHeaders
          );
        }

        // GET /api/database/backups (stats + saved backups list)
        if (method === 'GET' && pathname === '/api/database/backups') {
          const [stats, listRes] = await Promise.all([
            getLiveDatabaseStats(),
            db
              .prepare(
                'SELECT id, filename, size_bytes, counts_json, created_by, created_at FROM database_backups ORDER BY id DESC LIMIT 50'
              )
              .all(),
          ]);
          return jsonResponse(
            {
              ok: true,
              dbSizeBytes: stats.dbSizeBytes,
              counts: stats.counts,
              backups: (listRes.results || []).map(mapBackupRow),
            },
            200,
            corsHeaders
          );
        }

        // POST /api/database/backups (create and persist a new backup snapshot)
        if (method === 'POST' && pathname === '/api/database/backups') {
          const dump = await generateBackupDump();
          const createdAtIso = dump.generatedAt;
          const createdBy = auth.user?.full_name || auth.user?.username || 'Admin';

          // Guarantee unique filename even if clicked twice in the same second
          let uniqueFilename = dump.filename;
          const existing = await db
            .prepare('SELECT id FROM database_backups WHERE filename = ? LIMIT 1')
            .bind(uniqueFilename)
            .first();
          if (existing) {
            uniqueFilename = uniqueFilename.replace(/\.sql$/i, `-${Date.now().toString().slice(-3)}.sql`);
          }

          const insertRes = await db
            .prepare(
              'INSERT INTO database_backups (filename, size_bytes, sql_content, counts_json, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)'
            )
            .bind(uniqueFilename, dump.sizeBytes, dump.sql, JSON.stringify(dump.counts), createdBy, createdAtIso)
            .run();

          const createdRow = await db
            .prepare('SELECT id, filename, size_bytes, counts_json, created_by, created_at FROM database_backups WHERE id = ?')
            .bind(insertRes.meta.last_row_id)
            .first();
          const stats = await getLiveDatabaseStats();

          return jsonResponse(
            {
              ok: true,
              backup: mapBackupRow(createdRow),
              dbSizeBytes: stats.dbSizeBytes,
              counts: stats.counts,
            },
            201,
            corsHeaders
          );
        }

        // GET /api/database/backups/:id/download
        const backupDownloadMatch = pathname.match(/^\/api\/database\/backups\/(\d+)\/download$/);
        if (method === 'GET' && backupDownloadMatch) {
          const id = Number(backupDownloadMatch[1]);
          const row = await db
            .prepare('SELECT id, filename, size_bytes, sql_content, created_at FROM database_backups WHERE id = ? LIMIT 1')
            .bind(id)
            .first();
          if (!row) {
            return jsonResponse({ ok: false, error: 'Saved backup not found.' }, 404, corsHeaders);
          }
          return jsonResponse(
            {
              ok: true,
              id: row.id,
              filename: row.filename,
              size_bytes: Number(row.size_bytes || 0),
              sql: row.sql_content,
              created_at: row.created_at,
            },
            200,
            corsHeaders
          );
        }

        // DELETE /api/database/backups/:id
        const backupDeleteMatch = pathname.match(/^\/api\/database\/backups\/(\d+)$/);
        if (method === 'DELETE' && backupDeleteMatch) {
          const id = Number(backupDeleteMatch[1]);
          const delRes = await db.prepare('DELETE FROM database_backups WHERE id = ?').bind(id).run();
          if (!delRes.meta.changes) {
            return jsonResponse({ ok: false, error: 'Saved backup not found.' }, 404, corsHeaders);
          }
          const stats = await getLiveDatabaseStats();
          return jsonResponse(
            { ok: true, deletedId: id, dbSizeBytes: stats.dbSizeBytes, counts: stats.counts },
            200,
            corsHeaders
          );
        }

        // POST /api/database/restore (restore from saved backupId or uploaded SQL file)
        if (method === 'POST' && pathname === '/api/database/restore') {
          const body = await readJsonBody(request);
          let sqlText = '';
          let sourceName = String(body.filename || 'uploaded-backup.sql');

          if (body.backupId !== undefined && body.backupId !== null && body.backupId !== '') {
            const backupRow = await db
              .prepare('SELECT id, filename, sql_content FROM database_backups WHERE id = ? LIMIT 1')
              .bind(Number(body.backupId))
              .first();
            if (!backupRow) {
              return jsonResponse({ ok: false, error: 'Saved backup not found.' }, 404, corsHeaders);
            }
            sqlText = String(backupRow.sql_content || '');
            sourceName = backupRow.filename;
          } else {
            sqlText = String(body.sql || '');
          }

          if (!sqlText.trim()) {
            return jsonResponse({ ok: false, error: 'Backup file is empty or invalid.' }, 400, corsHeaders);
          }

          const isMySqlDump = /SET\s+FOREIGN_KEY_CHECKS/i.test(sqlText) || /ENGINE\s*=\s*InnoDB/i.test(sqlText);
          const allStatements = splitSqlStatements(sqlText, isMySqlDump);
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

            const delMatch = stmt.match(/^DELETE\s+FROM\s+"?([a-zA-Z0-9_]+)"?\s*$/i);
            if (delMatch) {
              const tbl = delMatch[1].toLowerCase();
              if (!ALLOWED_BACKUP_TABLE_SET.has(tbl)) {
                return jsonResponse({ ok: false, error: `Unsupported table in backup: ${tbl}` }, 400, corsHeaders);
              }
              touchedTables.add(tbl);
              executableStatements.push(`DELETE FROM ${tbl}`);
              continue;
            }

            const insMatch = stmt.match(/^INSERT\s+(?:(?:OR\s+REPLACE|OR\s+IGNORE|IGNORE)\s+)?INTO\s+"?([a-zA-Z0-9_]+)"?/i);
            if (insMatch) {
              const tbl = insMatch[1].toLowerCase();
              if (!ALLOWED_BACKUP_TABLE_SET.has(tbl)) {
                return jsonResponse({ ok: false, error: `Unsupported table in backup: ${tbl}` }, 400, corsHeaders);
              }
              touchedTables.add(tbl);
              const normalizedInsert = stmt.replace(/^INSERT\s+IGNORE\s+INTO/i, 'INSERT OR IGNORE INTO');
              executableStatements.push(normalizedInsert);
              continue;
            }

            return jsonResponse(
              { ok: false, error: 'Backup file contains unsupported SQL statements. Only ShipMate SQL backup files are allowed.' },
              400,
              corsHeaders
            );
          }

          if (executableStatements.length === 0) {
            return jsonResponse(
              { ok: false, error: 'No valid ShipMate database records were found in this backup file.' },
              400,
              corsHeaders
            );
          }

          // Preserve active admin session token so restoring does not immediately sign out the admin
          const currentToken = extractAuthToken(request);
          const currentExpiresAt = auth.user?.token_expires_at || new Date(Date.now() + TOKEN_TTL_SESSION_MS).toISOString();
          const currentUsername = auth.user?.username || '';
          const currentEmail = auth.user?.email || '';

          // If backup only has INSERTs without DELETEs for touched tables, clear those touched tables first
          const preDeletes = [];
          for (const tbl of touchedTables) {
            const hasDelete = executableStatements.some((s) => s.toUpperCase() === `DELETE FROM ${tbl.toUpperCase()}`);
            if (!hasDelete) {
              preDeletes.push(`DELETE FROM ${tbl}`);
            }
          }

          const finalStatements = [...preDeletes, ...executableStatements];
          const batchPrepares = finalStatements.map((s) => db.prepare(s));

          // Execute atomically in D1 batch
          await db.batch(batchPrepares);

          // Re-attach the active session token to the restored admin user row
          if (currentToken) {
            const restoredSelf = await db
              .prepare('SELECT id FROM admin_users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1')
              .bind(currentUsername, currentEmail)
              .first();
            if (restoredSelf) {
              await db
                .prepare('UPDATE admin_users SET auth_token = ?, token_expires_at = ? WHERE id = ?')
                .bind(currentToken, currentExpiresAt, restoredSelf.id)
                .run();
            } else {
              const fallbackAdmin = await db
                .prepare("SELECT id FROM admin_users WHERE role = 'Admin' AND status = 'Active' ORDER BY id ASC LIMIT 1")
                .first();
              if (fallbackAdmin) {
                await db
                  .prepare('UPDATE admin_users SET auth_token = ?, token_expires_at = ? WHERE id = ?')
                  .bind(currentToken, currentExpiresAt, fallbackAdmin.id)
                  .run();
              }
            }
          }

          const stats = await getLiveDatabaseStats();
          return jsonResponse(
            {
              ok: true,
              restoredFrom: sourceName,
              statementsExecuted: finalStatements.length,
              tablesRestored: Array.from(touchedTables),
              dbSizeBytes: stats.dbSizeBytes,
              counts: stats.counts,
            },
            200,
            corsHeaders
          );
        }
      }

      return jsonResponse({ ok: false, error: `Route not found: ${method} ${pathname}` }, 404, corsHeaders);
    } catch (err) {
      return jsonResponse({ ok: false, error: err?.message || 'Internal server error' }, 500, corsHeaders);
    }
  },
};
