/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { VOICE_CHUNK_BYTES } from './adminApi';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'adminApi.js'),
  'utf8',
);

describe('chunked voice upload client', () => {
  it('splits large voice files past the Vercel body cap', () => {
    expect(VOICE_CHUNK_BYTES).toBe(3 * 1024 * 1024);
    expect(src).toContain('uploadVoice');
    expect(src).toContain('/manage/media/upload/init/');
    expect(src).toContain('/manage/media/upload/chunk/');
    expect(src).toContain('/manage/media/upload/complete/');
  });
});
