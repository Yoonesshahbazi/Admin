/**
 * SPA API base. Cookie auth (SameSite=Lax) only works same-origin.
 * Vercel Production env sometimes bakes the Railway URL into the bundle;
 * on deployed hosts we always use this origin + /api/v1 (vercel.json rewrite).
 */
function isPrivateLanHost(hostname) {
  const parts = String(hostname || '').split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) return false;
  const nums = parts.map(Number);
  if (nums.some((n) => n < 0 || n > 255)) return false;
  const [a, b] = nums;
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function isLocalDevHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') {
    return true;
  }
  return isPrivateLanHost(host);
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
  // Vite proxy + httpOnly cookies: never call :8000 from the browser on local/LAN.
  if (orig && isLocalDevHost(hostname)) {
    return `${orig}/api/v1/`;
  }
  if (env.startsWith('http://') || env.startsWith('https://')) return `${env}/`;
  if (orig) return `${orig}${env.startsWith('/') ? env : `/${env}`}/`;
  return `${env}/`;
}
