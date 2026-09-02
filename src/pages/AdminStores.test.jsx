import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminStores from './AdminStores';

const flash = vi.hoisted(() => vi.fn());

vi.mock('../services/adminApi', () => ({
  adminApi: {
    listPartnerships: vi.fn(async () => ({ results: [], count: 0 })),
    listStores: vi.fn(),
    listPartnerImports: vi.fn(async () => ({ results: [], count: 0 })),
    syncOffers: vi.fn(),
    syncOffersStatus: vi.fn(),
    createStore: vi.fn(),
    updateStore: vi.fn(),
    deleteStore: vi.fn(),
  },
}));

vi.mock('../context/AdminAuthContext', () => ({
  useAdminAuth: () => ({ flash }),
}));

vi.mock('../components/ImageUploadField', () => ({
  default: () => null,
}));

import { adminApi } from '../services/adminApi';

const stores = [
  {
    id: 'sheydegame',
    name: 'Sheyde',
    nameFa: 'شیده گیم',
    storeKind: 'online',
    isActive: true,
    crawlerEnabled: true,
    lastCrawlStatus: '',
    lastCrawlNote: '',
  },
  {
    id: 'gameplayiran',
    name: 'GPI',
    nameFa: 'گیم پلی ایران',
    storeKind: 'online',
    isActive: true,
    crawlerEnabled: true,
    lastCrawlStatus: 'empty',
    lastCrawlNote: 'جستجو انجام شد؛ پیشنهاد هم‌خوان یافت نشد',
  },
];

describe('AdminStores single-store crawl', () => {
  beforeEach(() => {
    flash.mockReset();
    adminApi.listPartnerships.mockResolvedValue({ results: [], count: 0 });
    adminApi.listStores.mockResolvedValue({ results: stores, count: 2 });
    adminApi.syncOffers.mockReset();
    adminApi.syncOffersStatus.mockReset();
    adminApi.syncOffersStatus.mockResolvedValue({
      status: 'idle',
      activeJobs: [],
    });
  });

  it('starts an isolated crawl for that store only', async () => {
    adminApi.syncOffers.mockResolvedValue({
      status: 'started',
      isolatedStore: true,
      detail: 'کراول تکی فروشگاه «شیده گیم» شروع شد.',
      jobId: 9,
    });

    render(<AdminStores />);
    fireEvent.click(screen.getByRole('tab', { name: 'فروشگاه‌های فعال' }));

    const crawlBtns = await screen.findAllByRole('button', { name: 'کراول' });
    expect(crawlBtns).toHaveLength(2);
    fireEvent.click(crawlBtns[0]);

    await waitFor(() => {
      expect(adminApi.syncOffers).toHaveBeenCalledWith({
        storeId: 'sheydegame',
        skipFreshHours: 0,
      });
    });
    expect(flash).toHaveBeenCalledWith(
      'کراول تکی فروشگاه «شیده گیم» شروع شد.',
      'pending',
    );
    expect(adminApi.syncOffers).toHaveBeenCalledTimes(1);
  });

  it('shows a row progress bar while that store is crawling', async () => {
    adminApi.syncOffersStatus.mockResolvedValue({
      status: 'running',
      activeJobs: [
        {
          id: 9,
          status: 'running',
          kind: 'offers-store',
          isolatedStore: true,
          storeId: 'sheydegame',
          progressPct: 41,
          etaSeconds: 120,
          doneGames: 4,
          totalGames: 10,
          currentGame: 'FC 26',
        },
      ],
    });

    render(<AdminStores />);
    fireEvent.click(screen.getByRole('tab', { name: 'فروشگاه‌های فعال' }));

    const bar = await screen.findByRole('progressbar', {
      name: 'کراول تکی فروشگاه «شیده گیم»',
    });
    expect(bar).toHaveAttribute('aria-valuenow', '41');
    expect(bar.closest('tr')).toHaveClass('is-crawling');
  });

  it('stops the store crawl from the progress card', async () => {
    const user = userEvent.setup();
    adminApi.syncOffersStatus.mockResolvedValue({
      status: 'running',
      activeJobs: [
        {
          id: 9,
          status: 'running',
          kind: 'offers-store',
          isolatedStore: true,
          storeId: 'sheydegame',
          progressPct: 6.1,
          etaSeconds: 3 * 3600 + 38 * 60,
        },
      ],
    });
    adminApi.syncOffers.mockResolvedValue({
      status: 'cancelled',
      detail: 'کراول متوقف شد.',
    });

    render(<AdminStores />);
    fireEvent.click(screen.getByRole('tab', { name: 'فروشگاه‌های فعال' }));

    await user.click(await screen.findByRole('button', { name: 'توقف' }));
    await waitFor(() => {
      expect(adminApi.syncOffers).toHaveBeenCalledWith({
        cancel: true,
        jobId: 9,
      });
    });
    expect(flash).toHaveBeenCalledWith('کراول متوقف شد.', 'success');
  });

  it('asks before replacing an active crawl, then force-starts', async () => {
    const user = userEvent.setup();
    adminApi.syncOffersStatus.mockResolvedValue({
      status: 'running',
      activeJobs: [
        {
          id: 3,
          status: 'running',
          kind: 'offers',
          storeId: 'sheydegame',
        },
      ],
    });
    adminApi.syncOffers.mockResolvedValue({
      status: 'started',
      isolatedStore: true,
      detail: 'کراول تکی فروشگاه «گیم پلی ایران» شروع شد.',
      jobId: 11,
    });

    render(<AdminStores />);
    fireEvent.click(screen.getByRole('tab', { name: 'فروشگاه‌های فعال' }));

    const crawlBtns = await screen.findAllByRole('button', { name: 'کراول' });
    await user.click(crawlBtns[crawlBtns.length - 1]);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('کراول در حال اجراست');
    expect(adminApi.syncOffers).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'توقف و شروع کراول جدید' }));

    await waitFor(() => {
      expect(adminApi.syncOffers).toHaveBeenCalledWith({
        storeId: 'gameplayiran',
        skipFreshHours: 0,
        force: true,
      });
    });
  });
});
