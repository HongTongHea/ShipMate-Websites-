import { SAMPLE_CLIENTS } from '../data/shipmateData';

const LOCAL_CLIENTS_STORAGE_KEY = 'shipmate_sample_clients_v1';
const LOCAL_INDUSTRIES_STORAGE_KEY = 'shipmate_client_industries_v1';

export const DEFAULT_CLIENT_SECTORS = SAMPLE_CLIENTS.map((group, idx) => ({
  id: group.id,
  sector: group.sector,
  order: idx + 1,
}));

export const DEFAULT_CLIENT_SECTOR_MAP = Object.fromEntries(
  DEFAULT_CLIENT_SECTORS.map((s) => [s.id, s])
);

export function normalizeSectorSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function normalizeClientUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export function flattenDefaultClientIndustries() {
  return SAMPLE_CLIENTS.map((group, idx) => ({
    id: idx + 1,
    slug: group.id,
    value: group.id,
    label: group.sector,
    sector: group.sector,
    sort_order: idx + 1,
  }));
}

export function flattenDefaultSampleClients() {
  const rows = [];
  let seq = 1;
  for (const group of SAMPLE_CLIENTS) {
    for (const [name, websiteUrl] of group.clients || []) {
      rows.push({
        id: seq,
        name,
        sector_id: group.id,
        sector_label: group.sector,
        website_url: websiteUrl || '',
        sort_order: seq,
      });
      seq += 1;
    }
  }
  return rows;
}

export function groupClientsBySector(clients = [], industries = []) {
  const byId = new Map();
  const orderMap = new Map();

  industries.forEach((ind, idx) => {
    const slug = ind.slug || ind.value || ind.id;
    if (!slug) return;
    orderMap.set(slug, Number(ind.sort_order ?? idx + 1));
    byId.set(slug, {
      id: slug,
      industryId: typeof ind.id === 'number' ? ind.id : null,
      sector: ind.label || ind.sector || DEFAULT_CLIENT_SECTOR_MAP[slug]?.sector || slug,
      sort_order: Number(ind.sort_order ?? idx + 1),
      clients: [],
    });
  });

  for (const client of clients) {
    if (!client?.name) continue;
    const sectorId = client.sector_id || normalizeSectorSlug(client.sector_label) || 'other';
    if (!byId.has(sectorId)) {
      byId.set(sectorId, {
        id: sectorId,
        industryId: null,
        sector: client.sector_label || DEFAULT_CLIENT_SECTOR_MAP[sectorId]?.sector || sectorId,
        sort_order: DEFAULT_CLIENT_SECTOR_MAP[sectorId]?.order ?? 999,
        clients: [],
      });
    }
    byId.get(sectorId).clients.push(client);
  }
  const groups = Array.from(byId.values());
  groups.sort((a, b) => {
    const orderA = orderMap.has(a.id) ? orderMap.get(a.id) : (DEFAULT_CLIENT_SECTOR_MAP[a.id]?.order ?? 999);
    const orderB = orderMap.has(b.id) ? orderMap.get(b.id) : (DEFAULT_CLIENT_SECTOR_MAP[b.id]?.order ?? 999);
    if (orderA !== orderB) return orderA - orderB;
    return a.sector.localeCompare(b.sector);
  });
  return groups;
}

export function loadLocalIndustriesFallback() {
  try {
    const raw = window.localStorage.getItem(LOCAL_INDUSTRIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage read errors
  }
  return flattenDefaultClientIndustries();
}

export function saveLocalIndustriesFallback(industries) {
  try {
    window.localStorage.setItem(LOCAL_INDUSTRIES_STORAGE_KEY, JSON.stringify(industries));
  } catch {
    // ignore storage write errors
  }
}

export function loadLocalClientsFallback() {
  try {
    const raw = window.localStorage.getItem(LOCAL_CLIENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage read errors
  }
  return flattenDefaultSampleClients();
}

export function saveLocalClientsFallback(clients) {
  try {
    window.localStorage.setItem(LOCAL_CLIENTS_STORAGE_KEY, JSON.stringify(clients));
  } catch {
    // ignore storage write errors
  }
}
