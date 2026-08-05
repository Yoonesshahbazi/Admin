import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminBlogWriter from './AdminBlogWriter';

vi.mock('../services/adminApi', () => ({
  adminApi: {
    listBlogPosts: vi.fn(async () => ({ results: [] })),
    draftBlogWriter: vi.fn(),
    publishBlogWriter: vi.fn(),
  },
}));

vi.mock('../context/AdminAuthContext', () => ({
  useAdminAuth: () => ({ flash: vi.fn() }),
}));

import { adminApi } from '../services/adminApi';

describe('AdminBlogWriter', () => {
  beforeEach(() => {
    adminApi.listBlogPosts.mockResolvedValue({ results: [] });
    adminApi.draftBlogWriter.mockReset();
    adminApi.publishBlogWriter.mockReset();
  });

  it('drafts with Liara then publishes', async () => {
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

    fireEvent.click(screen.getByRole('button', { name: 'انتشار' }));
    await waitFor(() => {
      expect(adminApi.publishBlogWriter).toHaveBeenCalledWith(
        expect.objectContaining({
          titleFa: 'عنوان تست',
          bodyFa: '<p>بدنه</p>',
          isPublished: true,
        }),
      );
    });
  });
});
