import { describe, expect, it } from 'vitest';
import { ADMIN_PAGE_SIZE, totalPages, unwrapList } from './pagination';
import { formatFaNumber, toPersianDigits } from './digits';
import { FRONT_ORIGIN, mediaUrl } from './media';

describe('pagination', () => {
  it('unwrapList and totalPages', () => {
    expect(unwrapList([{ id: 1 }]).count).toBe(1);
    expect(unwrapList({ results: [], count: 40 }).count).toBe(40);
    expect(totalPages(40, ADMIN_PAGE_SIZE)).toBe(2);
  });
});

describe('digits', () => {
  it('formats persian numbers', () => {
    expect(toPersianDigits('42')).toBe('۴۲');
    expect(formatFaNumber(null)).toBe('—');
  });
});

describe('mediaUrl', () => {
  it('keeps absolute and prefixes relative with front origin', () => {
    expect(mediaUrl('https://cdn.example/a.png')).toBe('https://cdn.example/a.png');
    expect(mediaUrl('/covers/x.webp')).toBe(`${FRONT_ORIGIN.replace(/\/$/, '')}/covers/x.webp`);
    expect(mediaUrl('/media/u/1.png')).toContain('/media/u/1.png');
    expect(mediaUrl('')).toBe('');
  });
});
