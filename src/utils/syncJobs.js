export function formatEtaShort(seconds) {
  if (seconds == null || seconds === '') return '';
  const s = Number(seconds);
  if (!Number.isFinite(s) || s <= 0) return '';
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h && m) return `${h}h, ${m}m`;
  if (h) return `${h}h`;
  if (s < 60) return `${Math.max(1, Math.round(s))}s`;
  return `${Math.max(1, m)}m`;
}

export function formatEta(seconds) {
  if (seconds == null || seconds === '') return '';
  const s = Number(seconds);
  if (!Number.isFinite(s)) return '';
  if (s <= 0) return 'چند لحظه';
  if (s < 60) return `حدود ${Math.round(s)} ثانیه`;
  const m = Math.round(s / 60);
  if (m < 60) return `حدود ${m} دقیقه`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? `حدود ${h} ساعت و ${rm} دقیقه` : `حدود ${h} ساعت`;
}

export function isRunningStatus(status) {
  return (
    status === 'running' ||
    status === 'pending' ||
    status === 'started' ||
    status === 'busy'
  );
}

export function jobStoreId(job) {
  if (!job) return '';
  return String(
    job.storeId ||
      job.store_id ||
      job.params?.storeId ||
      job.params?.store_id ||
      '',
  ).trim();
}

export function isIsolatedJob(job) {
  if (!job) return false;
  return Boolean(
    job.isolatedStore ||
      job.isolated_store ||
      job.kind === 'offers-store',
  );
}

export function activeJobsFrom(status) {
  const listed = status?.activeJobs || status?.active_jobs;
  if (Array.isArray(listed) && listed.length) {
    return listed.filter((job) => isRunningStatus(job.status));
  }
  if (status && isRunningStatus(status.status) && status.id) {
    return [status];
  }
  return [];
}

export function describeCrawlJob(job, names = {}) {
  const sid = jobStoreId(job);
  const name = names[sid] || sid;
  if (isIsolatedJob(job) && name) {
    return `کراول تکی فروشگاه «${name}»`;
  }
  if (sid) {
    return `همگام‌سازی سراسری (الان «${names[sid] || sid}»)`;
  }
  if (job?.params?.gameId || job?.params?.game_id) {
    return `کراول بازی ${job.params.gameId || job.params.game_id}`;
  }
  if (job?.params?.discoverOnly || job?.params?.discover_only) {
    return 'کشف بازی جدید';
  }
  return 'همگام‌سازی سراسری';
}

export function describeNextCrawl(next) {
  if (!next) return 'کراول جدید';
  if (next.type === 'store') {
    return `کراول تکی فروشگاه «${next.storeName || next.storeId}»`;
  }
  if (next.type === 'missing') return 'همگام‌سازی ناموجودها';
  if (next.type === 'discover') return 'کشف بازی جدید';
  if (next.type === 'game') return `کراول بازی ${next.gameId}`;
  return 'همگام‌سازی سراسری';
}

export function jobForStore(activeJobs, storeId) {
  const sid = String(storeId || '').trim();
  if (!sid) return null;
  return (
    activeJobs.find((job) => isIsolatedJob(job) && jobStoreId(job) === sid) ||
    activeJobs.find((job) => !isIsolatedJob(job) && jobStoreId(job) === sid) ||
    null
  );
}

export function globalActiveJob(activeJobs) {
  return (
    activeJobs.find((job) => !isIsolatedJob(job) && job.kind !== 'offers-store') ||
    null
  );
}
