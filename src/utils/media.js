/** Resolve image paths for admin previews.
 * - Absolute / data URLs → as-is (except /covers|/banners|/stores mis-hosted on API)
 * - /media/... → API host (uploaded files)
 * - /covers|/banners|/stores|/avatars → front static host
 */
import { BASE_URL } from '../services/http';

export const FRONT_ORIGIN =
  import.meta.env.VITE_FRONT_ORIGIN || 'https://coremega.ir';

const SITE_STATIC = ['/covers/', '/banners/', '/stores/', '/avatars/'];

function apiOrigin() {
  try {
    if (String(BASE_URL).startsWith('/')) {
      return typeof window !== 'undefined' ? window.location.origin : '';
    }
    return new URL(BASE_URL).origin;
  } catch {
    return 'http://127.0.0.1:8000';
  }
}

function siteStaticPath(pathname) {
  return SITE_STATIC.some((prefix) => pathname.startsWith(prefix))
    ? pathname
    : null;
}

export function mediaUrl(path) {
  if (!path) return '';
  const p = String(path).trim();
  if (!p) return '';
  if (p.startsWith('data:')) return p;

  const origin = FRONT_ORIGIN.replace(/\/$/, '');

  if (/^https?:\/\//i.test(p) || p.startsWith('//')) {
    try {
      const href = p.startsWith('//') ? `https:${p}` : p;
      const u = new URL(href);
      const staticPath = siteStaticPath(u.pathname);
      if (staticPath) return `${origin}${staticPath}`;
      return href;
    } catch {
      return p;
    }
  }

  const normalized = p.startsWith('/') ? p : `/${p}`;
  if (normalized.startsWith('/media/')) {
    return `${apiOrigin()}${normalized}`;
  }
  return `${origin}${normalized}`;
}
