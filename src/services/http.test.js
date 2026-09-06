/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'http.js'),
  'utf8',
);

describe('admin http fetch errors', () => {
  it('maps network failures to a Persian local-dev hint', () => {
    expect(src).toContain('async function doFetch');
    expect(src).toContain('ارتباط با API برقرار نشد');
    expect(src).toContain('http://127.0.0.1:5174');
  });
});
