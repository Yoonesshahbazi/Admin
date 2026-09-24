/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { networkErrorMessage } from './http';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'http.js'),
  'utf8',
);

describe('admin http fetch errors', () => {
  it('maps network failures to a Persian local-dev hint only on localhost', () => {
    expect(src).toContain('async function doFetch');
    expect(src).toContain('postFormWithProgress');
    expect(networkErrorMessage('127.0.0.1')).toContain('http://127.0.0.1:5174');
    expect(networkErrorMessage('admin.coremega.ir')).toContain('فایل بزرگ');
    expect(networkErrorMessage('admin.coremega.ir')).not.toContain('5174');
  });
});
