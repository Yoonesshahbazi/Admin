import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import {
  activeJobsFrom,
  describeNextCrawl,
  isRunningStatus,
} from '../utils/syncJobs';
import Pagination from '../components/Pagination';
import Select from '../components/Select';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import CrawlProgressBar from '../components/CrawlProgressBar';
import CrawlReplaceDialog from '../components/CrawlReplaceDialog';

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
}

function formatPrice(n) {
  if (n == null) return '—';
  return `${Number(n).toLocaleString('fa-IR')} تومان`;
}

export default function AdminSyncedGames() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [consoleFilter, setConsoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState('');
  const [job, setJob] = useState(null);
  const [activeJobs, setActiveJobs] = useState([]);
  const [replaceDialog, setReplaceDialog] = useState(null);
  const [replaceBusy, setReplaceBusy] = useState(false);
  const [stoppingId, setStoppingId] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [q, consoleFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listSyncedGames({
        q: q.trim() || undefined,
        console: consoleFilter,
        page,
        page_size: ADMIN_PAGE_SIZE,
      });
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [q, consoleFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const stopPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const refreshJob = useCallback(
    async (jobId) => {
      try {
        const status = await adminApi.syncOffersStatus(
          jobId ? { job: jobId } : undefined
        );
        const active = activeJobsFrom(status);
        setActiveJobs(active);
        const display =
          (jobId && status?.id && String(status.id) === String(jobId)
            ? status
            : null) ||
          active[0] ||
          status;
        setJob(display);
        const running = active.length > 0 || isRunningStatus(display?.status);
        if (!running) {
          setSyncing(false);
          stopPoll();
          if (display?.status === 'completed') {
            const s = display.summary || {};
            setMsg(
              `همگام‌سازی تمام شد — upsert=${s.upserted ?? '—'} · حذف=${s.deleted ?? '—'} · کشف=${s.discovered ?? '—'}`
            );
            load();
          } else if (display?.status === 'failed') {
            setError(display.error || 'همگام‌سازی ناموفق بود');
          }
        } else {
          setSyncing(true);
        }
        return status;
      } catch {
        return null;
      }
    },
    [load]
  );

  useEffect(() => {
    refreshJob();
    return stopPoll;
  }, [refreshJob]);

  const runSync = async (payload, label, force) => {
    setSyncing(true);
    setMsg(label);
    setError('');
    const result = await adminApi.syncOffers(
      force ? { ...payload, force: true } : payload
    );
    const jobId = result.jobId || result.job_id || result.job?.id;
    setMsg(result.detail || 'شروع شد.');
    if (jobId) {
      await refreshJob(jobId);
      stopPoll();
      pollRef.current = setInterval(() => refreshJob(jobId), 4000);
    } else {
      setSyncing(false);
      setTimeout(() => load(), 8000);
    }
  };

  const startSync = async (payload, label, next) => {
    try {
      const status = await adminApi.syncOffersStatus();
      const active = activeJobsFrom(status);
      if (active.length) {
        setReplaceDialog({ payload, label, next, active });
        return;
      }
      await runSync(payload, label, false);
    } catch (e) {
      setError(e.message);
      setMsg('');
      setSyncing(false);
    }
  };

  const onConfirmReplace = async () => {
    if (!replaceDialog) return;
    const pending = replaceDialog;
    setReplaceDialog(null);
    setReplaceBusy(false);
    try {
      await runSync(pending.payload, pending.label, true);
    } catch (e) {
      setError(e.message);
      setMsg('');
      setSyncing(false);
    }
  };

  const onSyncAll = () =>
    startSync({}, 'همگام‌سازی صف فروشگاه‌ها شروع شد…', { type: 'global' });

  const onSyncMissing = () =>
    startSync(
      { missingOnly: true },
      'همگام‌سازی فقط بازی‌های ناموجود شروع شد…',
      { type: 'missing' }
    );

  const onDiscover = () =>
    startSync(
      { discoverOnly: true },
      'کشف بازی‌های جدید از فروشگاه‌ها شروع شد…',
      { type: 'discover' }
    );

  const onSyncGame = (gameId) =>
    startSync(
      { gameId },
      `همگام‌سازی بازی ${gameId} شروع شد…`,
      { type: 'game', gameId }
    );

  const onStopCrawl = async (target) => {
    const jobId = target?.id || target?.jobId || target?.job_id;
    if (!jobId) return;
    setStoppingId(jobId);
    try {
      const result = await adminApi.syncOffers({ cancel: true, jobId });
      setMsg(result.detail || 'کراول متوقف شد.');
      await refreshJob();
    } catch (e) {
      setError(e.message || 'توقف کراول ناموفق بود.');
    } finally {
      setStoppingId(null);
    }
  };

  const displayJob = activeJobs[0] || job;
  const jobRunning =
    syncing || activeJobs.length > 0 || isRunningStatus(displayJob?.status);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بازی‌های آپدیت‌شده</h2>
          <MoreInfo>
            <p>
              همه بازی‌های کاتالوگ (همان منبع سایت) — موجودها اول، سپس پایین‌ترین قیمت.
            </p>
            <p>
              «بروزرسانی همه» فروشگاه‌به‌فروشگاه قیمت را تازه می‌کند؛ کشف بازی جدید جداست.
            </p>
          </MoreInfo>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
            تازه‌سازی
          </button>
          <button type="button" className="btn-ghost" onClick={onDiscover}>
            کشف بازی جدید
          </button>
          <button type="button" className="btn-ghost" onClick={onSyncMissing}>
            فقط ناموجودها
          </button>
          <button
            type="button"
            className="btn-accent"
            onClick={onSyncAll}
            aria-label="بروزرسانی همه"
          >
            {jobRunning ? 'در حال همگام‌سازی…' : 'بروزرسانی همه'}
          </button>
        </div>
      </div>

      {jobRunning && displayJob ? (
        <CrawlProgressBar
          job={displayJob}
          onStop={displayJob.id ? () => onStopCrawl(displayJob) : undefined}
          stopping={stoppingId === displayJob.id}
        />
      ) : null}

      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجوی بازی..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select value={consoleFilter} onChange={(e) => setConsoleFilter(e.target.value)}>
          <option value="all">همه کنسول‌ها</option>
          <option value="playstation">PlayStation</option>
          <option value="xbox">Xbox</option>
        </Select>
        <span className="muted">{count} بازی</span>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {msg && <p className="muted">{msg}</p>}

      {loading ? (
        <p className="muted">در حال دریافت لیست...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>بازی</th>
                  <th>کنسول</th>
                  <th>موجودی</th>
                  <th>کمترین قیمت</th>
                  <th>فروشگاه‌ها</th>
                  <th>ظرفیت‌ها</th>
                  <th>آخرین آپدیت کراول</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="sync"
                        title="بازی‌ای در کاتالوگ نیست"
                        description="هنوز بازی‌ای در کاتالوگ ثبت نشده است."
                        actionLabel="مدیریت بازی‌ها"
                        actionTo="/games"
                        actionClassName="btn-ghost"
                      />
                    </td>
                  </tr>
                )}
                {items.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <strong>{g.titleFa || g.title}</strong>
                      <div className="muted" style={{ fontSize: '0.85rem' }}>
                        {g.title} · <code>{g.id}</code>
                      </div>
                    </td>
                    <td>{g.console === 'xbox' ? 'Xbox' : 'PS'}</td>
                    <td>
                      {g.inStock ? (
                        <span className="admin-badge">موجود</span>
                      ) : (
                        <span className="admin-badge soft">ناموجود</span>
                      )}
                    </td>
                    <td>{formatPrice(g.minPrice)}</td>
                    <td>{(g.stores || []).join('، ') || '—'}</td>
                    <td>{(g.capacities || []).map((c) => `c${c}`).join('، ') || '—'}</td>
                    <td>{formatDate(g.lastSyncedAt)}</td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => onSyncGame(g.id)}
                        >
                          کراول
                        </button>
                        <Link className="btn-ghost" to={`/offers?game=${encodeURIComponent(g.id)}`}>
                          قیمت‌ها
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} count={count} pageSize={ADMIN_PAGE_SIZE} onChange={setPage} />
        </>
      )}
      {replaceDialog ? (
        <CrawlReplaceDialog
          activeJobs={replaceDialog.active || activeJobs}
          nextLabel={describeNextCrawl(replaceDialog.next)}
          busy={replaceBusy}
          onConfirm={onConfirmReplace}
          onClose={() => {
            if (!replaceBusy) setReplaceDialog(null);
          }}
        />
      ) : null}
    </div>
  );
}
