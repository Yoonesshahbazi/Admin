/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  coverRequired,
  existingSavePayload,
  postToDraft,
} from './blogWriterForm';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AdminBlogWriter.jsx'),
  'utf8',
);

describe('AdminBlogWriter manual edit', () => {
  it('exposes manual start, existing-post edit, cover upload, and live save', () => {
    expect(src).toContain('شروع نوشته دستی');
    expect(src).toContain('ویرایش');
    expect(src).toContain('بارگذاری کاور بلاگ');
    expect(src).toContain('ذخیره روی سایت');
    expect(src).toContain('updateBlogPost');
    expect(src).toContain('getBlogPost');
    expect(src).toContain("folder=\"blog\"");
    expect(src).toContain('WRITER_LIST_SIZE');
    expect(src).toContain('Pagination');
    expect(src).toContain('عنوان، اسلاگ، بازی یا متن مطلب');
    expect(src).not.toContain('usePostAsContext');
  });

  it('maps a live post into the editor without Liara', () => {
    const draft = postToDraft({
      slug: 'post-54387ff1',
      titleFa: 'احکام بدنام',
      bodyFa: '<p>بدنه</p>',
      excerptFa: 'خلاصه',
      relatedGameId: 'ps-the-blood-of-dawnwalker',
      coverImage: '',
      isPublished: true,
    });
    expect(draft.existing).toBe(true);
    expect(draft.slug).toBe('post-54387ff1');
    expect(draft.titleFa).toBe('احکام بدنام');
    expect(draft.gameId).toBe('ps-the-blood-of-dawnwalker');
    expect(coverRequired(draft, true)).toBe(true);
    draft.coverImage = '/media/blog/dawn.jpg';
    expect(coverRequired(draft, true)).toBe(false);
    expect(existingSavePayload(draft, true)).toEqual({
      titleFa: 'احکام بدنام',
      bodyFa: '<p>بدنه</p>',
      excerptFa: 'خلاصه',
      relatedGameId: 'ps-the-blood-of-dawnwalker',
      coverImage: '/media/blog/dawn.jpg',
      isPublished: true,
    });
  });
});
