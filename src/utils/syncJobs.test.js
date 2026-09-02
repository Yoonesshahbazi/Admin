import { describe, expect, it } from 'vitest';
import {
  activeJobsFrom,
  describeCrawlJob,
  describeNextCrawl,
  formatEta,
  formatEtaShort,
  jobForStore,
} from './syncJobs';

describe('syncJobs', () => {
  it('formats eta', () => {
    expect(formatEta(0)).toBe('چند لحظه');
    expect(formatEta(45)).toBe('حدود 45 ثانیه');
    expect(formatEta(120)).toBe('حدود 2 دقیقه');
  });

  it('formats a compact eta', () => {
    expect(formatEtaShort(45)).toBe('45s');
    expect(formatEtaShort(120)).toBe('2m');
    expect(formatEtaShort(3 * 3600 + 38 * 60)).toBe('3h, 38m');
  });

  it('reads activeJobs from status payload', () => {
    const jobs = activeJobsFrom({
      status: 'completed',
      activeJobs: [
        { id: 1, status: 'running', kind: 'offers-store', storeId: 'sheydegame' },
        { id: 2, status: 'completed', kind: 'offers' },
      ],
    });
    expect(jobs).toHaveLength(1);
    expect(jobs[0].storeId).toBe('sheydegame');
  });

  it('describes isolated vs global next crawls', () => {
    expect(
      describeCrawlJob(
        { kind: 'offers-store', isolatedStore: true, storeId: 'sheydegame' },
        { sheydegame: 'شیده گیم' },
      ),
    ).toBe('کراول تکی فروشگاه «شیده گیم»');
    expect(describeNextCrawl({ type: 'global' })).toBe('همگام‌سازی سراسری');
  });

  it('picks the store row job, isolated first', () => {
    const isolated = {
      id: 9,
      status: 'running',
      kind: 'offers-store',
      storeId: 'sheydegame',
    };
    const cron = {
      id: 3,
      status: 'running',
      kind: 'offers',
      storeId: 'sheydegame',
    };
    expect(jobForStore([cron, isolated], 'sheydegame')).toEqual(isolated);
    expect(jobForStore([cron], 'sheydegame')).toEqual(cron);
    expect(jobForStore([cron], 'gameplayiran')).toBeNull();
  });
});
