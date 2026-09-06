/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'ImageUploadField.jsx'),
  'utf8',
);

describe('ImageUploadField confirmation', () => {
  it('flashes upload failures instead of failing silently', () => {
    expect(src).toContain("flash(msg, 'error')");
    expect(src).toContain('آپلود ناموفق بود');
  });
});
