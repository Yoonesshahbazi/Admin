/** @vitest-environment node */
import { describe, expect, it } from 'vitest';
import { isCookieSpaHost, resolveApiBase } from './apiBase';

describe('apiBase', () => {
  it('treats admin.coremega.ir as a cookie SPA host', () => {
    expect(isCookieSpaHost('admin.coremega.ir')).toBe(true);
    expect(isCookieSpaHost('coremega-admin.vercel.app')).toBe(true);
    expect(isCookieSpaHost('localhost')).toBe(false);
  });

  it('uses same-origin /api/v1 on the live admin host even if env points at Railway', () => {
    expect(
      resolveApiBase('https://api-production-1eef8.up.railway.app/api/v1', {
        hostname: 'admin.coremega.ir',
        origin: 'https://admin.coremega.ir',
      }),
    ).toBe('https://admin.coremega.ir/api/v1/');
  });

  it('uses same-origin /api/v1 on local Admin so cookie auth works', () => {
    expect(
      resolveApiBase('/api/v1', {
        hostname: '127.0.0.1',
        origin: 'http://127.0.0.1:5174',
      }),
    ).toBe('http://127.0.0.1:5174/api/v1/');
  });

  it('keeps same-origin proxy even if env points at Django :8000', () => {
    expect(
      resolveApiBase('http://127.0.0.1:8000/api/v1', {
        hostname: 'localhost',
        origin: 'http://localhost:5174',
      }),
    ).toBe('http://localhost:5174/api/v1/');
  });

  it('uses same-origin /api/v1 on Vite LAN Network URLs', () => {
    expect(
      resolveApiBase('http://127.0.0.1:8000/api/v1', {
        hostname: '10.103.147.216',
        origin: 'http://10.103.147.216:5174',
      }),
    ).toBe('http://10.103.147.216:5174/api/v1/');
  });
});
