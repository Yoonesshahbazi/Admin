import { resolveApiBase } from './apiBase';

const ENV_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/** @deprecated — httpOnly cookie auth */
export function getToken() {
  return null;
}

export function setToken() {
  try {
    localStorage.removeItem('coremega_admin_token');
  } catch {
    /* ignore */
  }
}

function resolveBase() {
  if (typeof window === 'undefined') {
    return resolveApiBase(ENV_BASE);
  }
  return resolveApiBase(ENV_BASE, {
    hostname: window.location.hostname,
    origin: window.location.origin,
  });
}

const BASE_URL = ENV_BASE;

function buildUrl(path, params) {
  const url = new URL(path.replace(/^\//, ''), resolveBase());
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value != null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function parseResponse(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    if (res.status === 401) {
      setToken();
    }
    let message = res.statusText || 'Request failed';
    if (data && typeof data === 'object') {
      if (data.detail) message = data.detail;
      else if (data.message) message = data.message;
      else {
        const parts = Object.entries(data).map(([k, v]) => {
          const text = Array.isArray(v) ? v.join(' ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
          return `${k}: ${text}`;
        });
        if (parts.length) message = parts.join(' · ');
      }
    } else if (typeof data === 'string' && data.trim()) {
      message = data.slice(0, 280);
    }
    const err = new Error(typeof message === 'string' ? message : 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function jsonHeaders(extra = {}) {
  return { Accept: 'application/json', ...extra };
}

async function doFetch(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error(
      'ارتباط با API برقرار نشد. فقط http://127.0.0.1:5174 را باز کن و بکند لوکال را روشن نگه دار.',
    );
  }
}

export async function get(path, params) {
  const res = await doFetch(buildUrl(path, params), {
    headers: jsonHeaders(),
    credentials: 'include',
  });
  return parseResponse(res);
}

export async function post(path, body) {
  const res = await doFetch(buildUrl(path), {
    method: 'POST',
    headers: jsonHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body ?? {}),
    credentials: 'include',
  });
  return parseResponse(res);
}

export async function postForm(path, formData) {
  const res = await doFetch(buildUrl(path), {
    method: 'POST',
    headers: jsonHeaders(),
    body: formData,
    credentials: 'include',
  });
  return parseResponse(res);
}

export async function put(path, body) {
  const res = await doFetch(buildUrl(path), {
    method: 'PUT',
    headers: jsonHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body ?? {}),
    credentials: 'include',
  });
  return parseResponse(res);
}

export async function patch(path, body) {
  const res = await doFetch(buildUrl(path), {
    method: 'PATCH',
    headers: jsonHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body ?? {}),
    credentials: 'include',
  });
  return parseResponse(res);
}

export async function del(path) {
  const res = await doFetch(buildUrl(path), {
    method: 'DELETE',
    headers: jsonHeaders(),
    credentials: 'include',
  });
  if (res.status === 204) return null;
  return parseResponse(res);
}

export { BASE_URL };
