export const CATEGORY_OPTIONS = [
  { value: 'ground', label: 'Ground / 49 CFR', short: 'Ground' },
  { value: 'air', label: 'Air / IATA', short: 'Air' },
  { value: 'ocean', label: 'Ocean / IMO', short: 'Ocean' },
  { value: 'multimodal', label: 'Multimodal / DOD', short: 'Multi' },
  { value: 'international', label: 'International & Customs', short: 'Intl' },
  { value: 'waste', label: 'Waste Manifests', short: 'Waste' },
];

export const CATEGORY_LABEL_MAP = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

export const BLOG_CATEGORY_OPTIONS = [
  { value: 'regulations', label: 'Regulations' },
  { value: 'accident-history', label: 'Accident History' },
  { value: 'e-learning', label: 'E-Learning' },
  { value: 'covid-19', label: 'Covid-19' },
  { value: 'company-values', label: 'Company Values' },
];

export const BLOG_CAT_MAP = Object.fromEntries(BLOG_CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

export const EMPTY_FORM = {
  title: '',
  category: 'ground',
  meta: '',
  image_url: '',
  pdf_url: '',
  sort_order: 0,
};

export const EMPTY_POST = {
  title: '',
  author: 'Steve Hunt',
  published_date: '',
  category: 'regulations',
  read_time: '4 min read',
  image_url: '',
  source_url: '',
  excerpt: '',
  content_text: '',
};

export const EMPTY_USER = {
  full_name: '',
  username: '',
  email: '',
  password: '',
  role: 'Editor',
  status: 'Active',
};

export const ACTIVE_TAB_LABELS = {
  dashboard: 'Dashboard',
  library: 'Library Forms',
  blog: 'Blog Posts',
  inquiries: 'Email Inquiries',
  users: 'Users',
  settings: 'Settings',
};

export function getInitials(name = 'AD') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function formatDate(iso) {
  if (!iso) return 'Never';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return String(iso);
  }
}
