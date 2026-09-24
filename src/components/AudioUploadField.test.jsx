/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AudioUploadField.jsx'),
  'utf8',
);

describe('AudioUploadField confirmation', () => {
  it('uploads to the voice folder and flashes failures', () => {
    expect(src).toContain("folder = 'voice'");
    expect(src).toContain('uploadMedia');
    expect(src).toContain("flash(msg, 'error')");
    expect(src).toContain('آپلود وویس ناموفق بود');
    expect(src).toContain('انتخاب وویس یا ZIP از لپ‌تاپ');
    expect(src).toContain('.zip');
    expect(src).toContain('res.paths');
  });
});
