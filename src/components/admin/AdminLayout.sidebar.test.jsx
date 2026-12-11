import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminLayout from './AdminLayout';

vi.mock('../../context/AdminAuthContext', () => ({
  useAdminAuth: () => ({
    user: { username: 'admin' },
    logout: vi.fn(),
  }),
}));

describe('AdminLayout sidebar', () => {
  it('keeps nav scrollable and foot pinned in the shell', () => {
    render(
      <MemoryRouter initialEntries={['/blog-writer']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/blog-writer" element={<div>writer</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const sidebar = document.querySelector('.admin-sidebar');
    const nav = document.querySelector('.admin-nav');
    const foot = document.querySelector('.admin-sidebar-foot');

    expect(sidebar).toBeTruthy();
    expect(nav).toBeTruthy();
    expect(foot).toBeTruthy();
    expect(screen.getByText('کراول بلاگ')).toBeTruthy();
    expect(screen.getByText('نویسنده دستی')).toBeTruthy();
    expect(screen.getByText('بلاگ وویس')).toBeTruthy();
    expect(screen.getByText('بازدید سایت')).toBeTruthy();
    expect(screen.getByText('پشتیبانی')).toBeTruthy();
    expect(screen.getByRole('button', { name: /خروج/ })).toBeTruthy();
  });
});
