/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isLocalDevHost } from '../services/apiBase';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AdminLogin.jsx'),
  'utf8',
);

describe('AdminLogin local hint', () => {
  it('treats loopback and private LAN as local, not production admin', () => {
    expect(isLocalDevHost('127.0.0.1')).toBe(true);
    expect(isLocalDevHost('localhost')).toBe(true);
    expect(isLocalDevHost('10.103.147.216')).toBe(true);
    expect(isLocalDevHost('admin.coremega.ir')).toBe(false);
  });

  it('shows documented local staff credentials on local hosts', () => {
    expect(src).toContain('isLocalDevHost');
    expect(src).toContain('devlocal');
    expect(src).toContain('LocalTest99!');
    expect(src).toContain('http://127.0.0.1:5174');
  });
});
