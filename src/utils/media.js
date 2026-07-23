/** Front site hosts static covers/banners under /covers and /banners */
export const FRONT_ORIGIN =
  import.meta.env.VITE_FRONT_ORIGIN || 'https://coremega-front.vercel.app';

export function mediaUrl(path) {
  if (!path) return '';
  const p = String(path).trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p) || p.startsWith('data:')) return p;
  if (p.startsWith('//')) return `https:${p}`;
  const origin = FRONT_ORIGIN.replace(/\/$/, '');
  return p.startsWith('/') ? `${origin}${p}` : `${origin}/${p}`;
}
