/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { limitAttachments, validateStaffTicket } from '../utils/supportForm';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AdminSupport.jsx'),
  'utf8',
);

describe('staff ticket form', () => {
  it('requires a user, category, title, and body', () => {
    expect(validateStaffTicket({ userId: '', category: 'returns', subject: 'عنوان', body: 'شرح' })).toBe(
      'کاربر را انتخاب کن.',
    );
    expect(validateStaffTicket({ userId: 1, category: '', subject: 'عنوان', body: 'شرح' })).toBe(
      'دسته موضوع را انتخاب کن.',
    );
    expect(
      validateStaffTicket({ userId: 1, category: 'returns', subject: 'عنوان', body: 'شرح' }),
    ).toBe('');
  });

  it('keeps at most two image or pdf files', () => {
    const png = { name: 'a.png', type: 'image/png', size: 10 };
    const kept = limitAttachments([], [png, png, png]);
    expect(kept.files).toHaveLength(2);
    expect(kept.error).toBe('حداکثر ۲ فایل می‌توانی پیوست کنی.');
  });
});

describe('Admin support screen', () => {
  it('splits by category and can reply, close, attach, and open a ticket for a user', () => {
    expect(src).toContain('دسته موضوع');
    expect(src).toContain('ارسال پاسخ');
    expect(src).toContain('بستن تیکت');
    expect(src).toContain('تیکت برای کاربر');
    expect(src).toContain('file.url');
    expect(src).toContain('replySupportTicket');
    expect(src).toContain('closeSupportTicket');
    expect(src).toContain('createSupportTicket');
  });
});
