const DEFAULT_CLOUDFLARE_API = 'https://shipmate-api.tonghear1111.workers.dev';
const RAW_BASE = String(import.meta.env.VITE_API_URL ?? DEFAULT_CLOUDFLARE_API)
  .trim()
  .replace(/\/+$/, '');

export const API_BASE_URL = RAW_BASE;

export function apiUrl(path) {
  if (!path) return RAW_BASE;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return RAW_BASE ? `${RAW_BASE}${normalized}` : normalized;
}
