export const CATEGORY_OPTIONS = [
  { value: "ground", label: "Ground / 49 CFR", short: "Ground" },
  { value: "air", label: "Air / IATA", short: "Air" },
  { value: "ocean", label: "Ocean / IMO", short: "Ocean" },
  { value: "multimodal", label: "Multimodal / DOD", short: "Multi" },
  { value: "international", label: "International & Customs", short: "Intl" },
  { value: "waste", label: "Waste Manifests", short: "Waste" },
];

export const CATEGORY_LABEL_MAP = Object.fromEntries(
  CATEGORY_OPTIONS.map((c) => [c.value, c.label]),
);

export const BLOG_CATEGORY_OPTIONS = [
  { value: "regulations", label: "Regulations" },
  { value: "accident-history", label: "Accident History" },
  { value: "e-learning", label: "E-Learning" },
  { value: "covid-19", label: "Covid-19" },
  { value: "company-values", label: "Company Values" },
];

export const BLOG_CAT_MAP = Object.fromEntries(
  BLOG_CATEGORY_OPTIONS.map((c) => [c.value, c.label]),
);

export const EMPTY_FORM = {
  title: "",
  category: "ground",
  meta: "",
  image_url: "",
  pdf_url: "",
  sort_order: 0,
};

export const EMPTY_POST = {
  title: "",
  author: "Steve Hunt",
  published_date: "",
  category: "regulations",
  read_time: "4 min read",
  image_url: "",
  source_url: "",
  excerpt: "",
  content_text: "",
};

export const CLIENT_SECTOR_OPTIONS = [
  { value: "aerospace", label: "Aerospace" },
  { value: "automotive", label: "Automotive" },
  { value: "cosmetics", label: "Cosmetics" },
  { value: "chemical", label: "Chemical" },
  { value: "communications", label: "Communications" },
  { value: "consumer-products", label: "Consumer Products" },
  { value: "electronics", label: "Electronics, Technology & Computers" },
  { value: "government", label: "Government" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "military", label: "Military" },
  { value: "pharmaceutical", label: "Pharmaceutical" },
  { value: "retail", label: "Retail" },
  { value: "3pl", label: "Third Party Logistics & Stevedoring" },
  { value: "transportation", label: "Transportation" },
];

export const CLIENT_SECTOR_MAP = Object.fromEntries(
  CLIENT_SECTOR_OPTIONS.map((s) => [s.value, s.label]),
);

export const EMPTY_CLIENT = {
  name: "",
  sector_id: "aerospace",
  sector_label: "Aerospace",
  website_url: "",
  sort_order: 0,
};

export const EMPTY_TRAINING_COURSE = {
  title: "",
  category: "dg-transport",
  badge_label: "COURSE SYLLABUS PDF",
  pdf_url: "",
  sort_order: 0,
};

export function defaultPermissionsForRole(role) {
  if (role === "Admin") return { create: true, edit: true, delete: true };
  if (role === "Editor") return { create: true, edit: true, delete: false };
  return { create: false, edit: false, delete: false };
}

export function resolveUserPermissions(user) {
  if (!user) return { create: false, edit: false, delete: false };
  if (user.role === "Admin") return { create: true, edit: true, delete: true };
  if (user.permissions && typeof user.permissions === "object") {
    return {
      create: Boolean(user.permissions.create),
      edit: Boolean(user.permissions.edit),
      delete: Boolean(user.permissions.delete),
    };
  }
  return defaultPermissionsForRole(user.role);
}

export const EMPTY_USER = {
  full_name: "",
  username: "",
  email: "",
  password: "",
  role: "Editor",
  status: "Active",
  permissions: { create: true, edit: true, delete: false },
};

export const ACTIVE_TAB_LABELS = {
  dashboard: "Dashboard",
  library: "Library Forms",
  training: "Training Courses",
  blog: "Blog Posts",
  clients: "Client List",
  inquiries: "Email Inquiries",
  users: "Users",
  settings: "Settings",
};

export function getInitials(name = "AD") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function formatDate(iso) {
  if (!iso) return "Never";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

export function parseRecordTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isNaN(t) ? null : t;
  }
  const str = String(value).trim();
  if (!str) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)
    ? `${str.replace(" ", "T")}Z`
    : str;
  const t = Date.parse(normalized);
  return Number.isNaN(t) ? null : t;
}

export function isWithinRange(record, rangePill) {
  if (!rangePill || rangePill === "all") return true;
  const days = rangePill === "7d" ? 7 : 30;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const ts =
    parseRecordTimestamp(record?.updated_at) ??
    parseRecordTimestamp(record?.created_at) ??
    parseRecordTimestamp(record?.published_date || record?.date);
  if (ts === null) return false;
  return ts >= cutoff;
}

function startOfLocalDay(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

function formatShortDay(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function prettifyCategorySlug(slug) {
  return String(slug || "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function mergeCategories(defaults, apiList = [], records = []) {
  const byValue = new Map();
  const base = Array.isArray(apiList) && apiList.length > 0 ? apiList : defaults;
  base.forEach((c) => {
    const val = c.value || c.slug;
    if (!val) return;
    byValue.set(val, {
      id: c.id ?? null,
      scope: c.scope || "",
      value: val,
      label: c.label || prettifyCategorySlug(val),
      short:
        c.short ||
        c.short_label ||
        (c.label || prettifyCategorySlug(val)).split(/[\s/]+/)[0].slice(0, 12),
    });
  });
  (records || []).forEach((rec) => {
    const val = rec?.category;
    if (!val || byValue.has(val)) return;
    const label = rec.categoryLabel || rec.category_label || prettifyCategorySlug(val);
    byValue.set(val, {
      id: null,
      scope: "",
      value: val,
      label,
      short: label.split(/[\s/]+/)[0].slice(0, 12),
    });
  });
  return Array.from(byValue.values());
}

export function buildFormsChartData(forms, rangePill, libraryCategories = CATEGORY_OPTIONS) {
  if (rangePill === "all") {
    return libraryCategories.map((c) => ({
      value: c.value,
      short: c.short || c.label.slice(0, 10),
      label: c.label,
      count: forms.filter((f) => f.category === c.value).length,
    }));
  }

  const now = new Date();
  const todayStart = startOfLocalDay(now);
  const DAY_MS = 24 * 60 * 60 * 1000;
  const timestamps = forms
    .map(
      (f) =>
        parseRecordTimestamp(f?.updated_at) ??
        parseRecordTimestamp(f?.created_at),
    )
    .filter((t) => t !== null);

  if (rangePill === "7d") {
    const buckets = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const start = todayStart - offset * DAY_MS;
      const end = start + DAY_MS;
      const d = new Date(start);
      const lbl = formatShortDay(d);
      const count = timestamps.filter((t) => t >= start && t < end).length;
      buckets.push({
        value: `d-${offset}`,
        short: lbl,
        label: lbl,
        count,
      });
    }
    return buckets;
  }

  // 30 days: 6 buckets of 5 days each
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const endOffset = i * 5;
    const startOffset = endOffset + 4;
    const start = todayStart - startOffset * DAY_MS;
    const end = todayStart - endOffset * DAY_MS + DAY_MS;
    const dStart = new Date(start);
    const dEnd = new Date(end - 1);
    const sameMonth = dStart.getMonth() === dEnd.getMonth();
    const short = sameMonth
      ? `${formatShortDay(dStart)}–${dEnd.getDate()}`
      : `${formatShortDay(dStart)}–${formatShortDay(dEnd)}`;
    const label = `${formatShortDay(dStart)} – ${formatShortDay(dEnd)}`;
    const count = timestamps.filter((t) => t >= start && t < end).length;
    buckets.push({
      value: `w-${i}`,
      short,
      label,
      count,
    });
  }
  return buckets;
}
