import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminBlogWriter from './AdminBlogWriter';

const flash = vi.hoisted(() => vi.fn());

vi.mock('../services/adminApi', () => ({
  adminApi: {
    listBlogPosts: vi.fn(async () => ({ results: [] })),
    draftBlogWriter: vi.fn(),
    publishBlogWriter: vi.fn(),
    uploadMedia: vi.fn(),
  },
}));

vi.mock('../context/AdminAuthContext', () => ({
  useAdminAuth: () => ({ flash }),
}));

vi.mock('../components/ImageUploadField', () => ({
  default: ({ label, value, onChange }) => (
    <label>
      <span>{label}</span>
      <input
        aria-label={label}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  ),
}));

import { adminApi } from '../services/adminApi';

describe('AdminBlogWriter', () => {
  beforeEach(() => {
    flash.mockReset();
    adminApi.listBlogPosts.mockResolvedValue({ results: [] });
    adminApi.draftBlogWriter.mockReset();
    adminApi.publishBlogWriter.mockReset();
  });

  it('drafts with Liara then publishes with cover image', async () => {
    adminApi.draftBlogWriter.mockResolvedValue({
      titleFa: 'عنوان تست',
      bodyFa: '<p>بدنه</p>',
      gameId: 'ps-astro',
      gameTitle: 'Astro Bot',
    });
    adminApi.publishBlogWriter.mockResolvedValue({
      ok: true,
      post: { slug: 'onvan-test', path: '/blog/onvan-test' },
    });

    render(<AdminBlogWriter />);
    fireEvent.change(screen.getByPlaceholderText(/قبل خرید اکانت/), {
      target: { value: 'آسترو بات ظرفیت' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ساخت پیش‌نویس/ }));

    await screen.findByDisplayValue('عنوان تست');
    expect(adminApi.draftBlogWriter).toHaveBeenCalled();
    expect(document.querySelector('.admin-writer-layout.is-drafting')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('تصویر کاور بلاگ'), {
      target: { value: '/media/blog/astro-cover.webp' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'انتشار' }));
    await waitFor(() => {
      expect(adminApi.publishBlogWriter).toHaveBeenCalledWith(
        expect.objectContaining({
          titleFa: 'عنوان تست',
          bodyFa: '<p>بدنه</p>',
          coverImage: '/media/blog/astro-cover.webp',
          isPublished: true,
        }),
      );
    });
  });

  it('blocks publish when cover image is missing', async () => {
    adminApi.draftBlogWriter.mockResolvedValue({
      titleFa: 'عنوان تست',
      bodyFa: '<p>بدنه</p>',
      gameId: '',
      gameTitle: '',
    });

    render(<AdminBlogWriter />);
    fireEvent.change(screen.getByPlaceholderText(/قبل خرید اکانت/), {
      target: { value: 'موضوع' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ساخت پیش‌نویس/ }));
    await screen.findByDisplayValue('عنوان تست');

    fireEvent.click(screen.getByRole('button', { name: 'انتشار' }));
    await waitFor(() => {
      expect(flash).toHaveBeenCalledWith(
        'برای انتشار، تصویر کاور بلاگ لازم است.',
        'error',
      );
    });
    expect(adminApi.publishBlogWriter).not.toHaveBeenCalled();
  });
});
