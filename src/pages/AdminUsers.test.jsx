import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminUsers from './AdminUsers';
import { adminApi } from '../services/adminApi';

vi.mock('../services/adminApi', () => ({
  adminApi: {
    listUsers: vi.fn(),
    setUserPassword: vi.fn(),
    refreshUserToken: vi.fn(),
  },
}));

describe('AdminUsers set password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminApi.listUsers.mockResolvedValue({
      results: [
        {
          id: 7,
          username: 'realyoones',
          phone: '09120000000',
          isStaff: false,
          successfulInvites: 0,
        },
      ],
      count: 1,
    });
    window.prompt = vi.fn(() => 'Yoones8875');
  });

  it('calls admin set-password API from the users table', async () => {
    adminApi.setUserPassword.mockResolvedValueOnce({
      message: 'رمز کاربر «realyoones» به‌روز شد.',
    });
    render(<AdminUsers />);
    await waitFor(() => {
      expect(screen.getByText('realyoones')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'تنظیم رمز' }));
    await waitFor(() => {
      expect(adminApi.setUserPassword).toHaveBeenCalledWith(7, 'Yoones8875');
    });
    expect(screen.getByText('رمز کاربر «realyoones» به‌روز شد.')).toBeInTheDocument();
  });
});
