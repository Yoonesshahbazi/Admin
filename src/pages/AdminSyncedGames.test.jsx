import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import AdminSyncedGames from './AdminSyncedGames';

vi.mock('../services/adminApi', () => ({
  adminApi: {
    listSyncedGames: vi.fn(),
    syncOffers: vi.fn(),
    syncOffersStatus: vi.fn(),
  },
}));

import { adminApi } from '../services/adminApi';

describe('AdminSyncedGames crawl replace', () => {
  beforeEach(() => {
    adminApi.listSyncedGames.mockResolvedValue({ results: [], count: 0 });
    adminApi.syncOffers.mockReset();
    adminApi.syncOffersStatus.mockReset();
  });

  it('confirms before replacing an active global crawl', async () => {
    const user = userEvent.setup();
    adminApi.syncOffersStatus.mockResolvedValue({
      status: 'running',
      kind: 'offers',
      activeJobs: [{ id: 3, status: 'running', kind: 'offers' }],
      progressPct: 20,
    });
    adminApi.syncOffers.mockResolvedValue({
      status: 'started',
      jobId: 12,
      detail: 'شروع شد.',
    });

    render(
      <MemoryRouter>
        <AdminSyncedGames />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: 'بروزرسانی همه' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('کراول در حال اجراست');
    expect(adminApi.syncOffers).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'توقف و شروع کراول جدید' }));
    await waitFor(() => {
      expect(adminApi.syncOffers).toHaveBeenCalledWith({ force: true });
    });
  });
});
