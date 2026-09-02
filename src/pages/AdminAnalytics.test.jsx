import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminAnalytics from './AdminAnalytics';

const flash = vi.hoisted(() => vi.fn());

vi.mock('../services/adminApi', () => ({
  adminApi: {
    analyticsSummary: vi.fn(),
    analyticsExcludeIp: vi.fn(),
  },
}));

vi.mock('../context/AdminAuthContext', () => ({
  useAdminAuth: () => ({ flash }),
}));

import { adminApi } from '../services/adminApi';

describe('AdminAnalytics', () => {
  beforeEach(() => {
    flash.mockReset();
    adminApi.analyticsSummary.mockReset();
    adminApi.analyticsExcludeIp.mockReset();
  });

  it('shows google organic, city, device and excludes current IP', async () => {
    adminApi.analyticsSummary.mockResolvedValue({
      days: 30,
      totals: { visits: 2, visitors: 2, newVisitors: 1, googleOrganic: 1 },
      byCity: [{ city: 'Tehran', country: 'IR', visits: 1 }],
      byDevice: [{ device: 'desktop', visits: 2 }],
      byPage: [{ path: '/blog/gheymat-account-gta-6', visits: 1 }],
      recent: [
        {
          createdAt: '2026-08-12T10:00:00Z',
          path: '/blog/gheymat-account-gta-6',
          source: 'google_organic',
          device: 'desktop',
          city: 'Tehran',
          isNewVisitor: true,
        },
      ],
      excludedIps: [],
    });
    adminApi.analyticsExcludeIp.mockResolvedValue({
      ip: '203.0.113.10',
      message: 'IP 203.0.113.10 از آمار بازدید حذف شد.',
    });

    render(<AdminAnalytics />);

    await screen.findByRole('heading', { name: 'بازدید سایت' });
    expect(screen.getAllByText('Tehran').length).toBeGreaterThan(0);
    expect(screen.getAllByText('دسکتاپ').length).toBeGreaterThan(0);
    expect(screen.getAllByText('گوگل ارگانیک').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'IP من را از آمار حذف کن' }));
    await waitFor(() => {
      expect(adminApi.analyticsExcludeIp).toHaveBeenCalled();
      expect(flash).toHaveBeenCalledWith(
        'IP 203.0.113.10 از آمار بازدید حذف شد.',
        'success',
      );
    });
  });
});
