/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../vite.config.js'),
  'utf8',
);
const mainSrc = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../main.jsx'),
  'utf8',
);

describe('Admin Vite production-API proxy', () => {
  it('strips Authorization and Secure cookies for localhost', () => {
    expect(src).toContain('stripClientAuthorization');
    expect(src).toContain('stripIncomingApiAuth');
    expect(src).toContain("delete req.headers.authorization");
    expect(src).toContain('rewriteProdCookiesForLocalhost');
    expect(src).toContain("https://coremega.ir");
    expect(src).toContain("LOCAL_API === '0'");
  });

  it('strips Authorization from browser fetch before login', () => {
    expect(mainSrc).toContain("headers.delete('Authorization')");
  });
});
