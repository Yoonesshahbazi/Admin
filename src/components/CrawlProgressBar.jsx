import { formatEtaShort } from '../utils/syncJobs';

export default function CrawlProgressBar({
  job,
  label,
  compact = false,
  onStop,
  stopping = false,
}) {
  if (!job) return null;
  const pct = job.progressPct ?? job.progress_pct ?? 0;
  const etaLabel = formatEtaShort(job.etaSeconds ?? job.eta_seconds);
  const width = `${Math.min(100, Number(pct) || 0)}%`;

  return (
    <div className={`admin-sync-progress${compact ? ' is-compact' : ''}`}>
      <div className="admin-sync-progress__head">
        <strong>{Number(pct).toLocaleString('fa-IR')}٪</strong>
        {etaLabel ? (
          <span className="admin-sync-progress__eta">{etaLabel}</span>
        ) : null}
        {onStop ? (
          <button
            type="button"
            className="btn-ghost admin-sync-progress__stop"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onStop();
            }}
            disabled={stopping}
          >
            {stopping ? '…' : 'توقف'}
          </button>
        ) : null}
      </div>
      <div
        className="admin-sync-progress__bar"
        role="progressbar"
        aria-label={label || 'پیشرفت کراول'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Number(pct) || 0)}
      >
        <span style={{ width }} />
      </div>
    </div>
  );
}
