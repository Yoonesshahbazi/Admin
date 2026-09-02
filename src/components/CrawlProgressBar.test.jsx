import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CrawlProgressBar from './CrawlProgressBar';
import CrawlReplaceDialog from './CrawlReplaceDialog';

describe('CrawlProgressBar', () => {
  it('renders a compact bar with short eta and no details', () => {
    render(
      <CrawlProgressBar
        compact
        label="کراول تکی فروشگاه «شیده گیم»"
        job={{
          progressPct: 41,
          etaSeconds: 120,
          doneGames: 4,
          totalGames: 10,
          currentGame: 'FC 26',
        }}
      />,
    );
    const bar = screen.getByRole('progressbar', {
      name: 'کراول تکی فروشگاه «شیده گیم»',
    });
    expect(bar).toHaveAttribute('aria-valuenow', '41');
    expect(screen.getByText('۴۱٪')).toBeInTheDocument();
    expect(screen.getByText('2m')).toBeInTheDocument();
    expect(screen.queryByText('FC 26')).not.toBeInTheDocument();
    expect(screen.queryByText(/بازی/)).not.toBeInTheDocument();
  });

  it('stops that crawl when توقف is pressed', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    render(
      <CrawlProgressBar
        compact
        job={{ id: 9, progressPct: 6.1, etaSeconds: 3 * 3600 + 38 * 60 }}
        onStop={onStop}
      />,
    );
    expect(screen.getByText('3h, 38m')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'توقف' }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe('CrawlReplaceDialog', () => {
  it('asks before replacing an active crawl', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <CrawlReplaceDialog
        activeJobs={[
          {
            kind: 'offers',
            status: 'running',
            storeId: 'sheydegame',
          },
        ]}
        names={{ sheydegame: 'شیده گیم' }}
        nextLabel="کراول تکی فروشگاه «گیم پلی ایران»"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('dialog')).toHaveTextContent('کراول در حال اجراست');
    expect(screen.getByRole('dialog')).toHaveTextContent('همگام‌سازی سراسری');
    expect(screen.getByRole('dialog')).toHaveTextContent('گیم پلی ایران');
    await user.click(screen.getByRole('button', { name: 'توقف و شروع کراول جدید' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
