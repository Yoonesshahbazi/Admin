/**
 * SPA API base. Cookie auth (SameSite=Lax) only works same-origin.
 * Vercel Production env sometimes bakes the Railway URL into the bundle;
 * on deployed hosts we always use this origin + /api/v1 (vercel.json rewrite).
 */
export function isLocalDevHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

export function isCookieSpaHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (!host || isLocalDevHost(host)) return false;
  return (
    host === 'coremega.ir' ||
    host.endsWith('.coremega.ir') ||
    host === 'cormega.ir' ||
    host.endsWith('.cormega.ir') ||
    host.endsWith('.vercel.app')
  );
}

export function resolveApiBase(
  envBase,
  { hostname = '', origin = '' } = {},
) {
  const env = String(envBase || '/api/v1').replace(/\/$/, '');
  const orig = String(origin || '').replace(/\/$/, '');
  if (orig && isCookieSpaHost(hostname)) {
    return `${orig}/api/v1/`;
  }
  if (env.startsWith('http://') || env.startsWith('https://')) return `${env}/`;
  if (orig) return `${orig}${env.startsWith('/') ? env : `/${env}`}/`;
  return `${env}/`;
}
