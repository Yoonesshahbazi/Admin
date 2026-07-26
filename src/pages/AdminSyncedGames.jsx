import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import Select from '../components/Select';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';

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

function formatEta(seconds) {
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
        setJob(status);
        const running =
          status.status === 'running' ||
          status.status === 'pending' ||
          status.status === 'started' ||
          status.status === 'busy';
        if (!running) {
          setSyncing(false);
          stopPoll();
          if (status.status === 'completed') {
            const s = status.summary || {};
            setMsg(
              `همگام‌سازی تمام شد — upsert=${s.upserted ?? '—'} · حذف=${s.deleted ?? '—'} · کشف=${s.discovered ?? '—'}`
            );
            load();
          } else if (status.status === 'failed') {
            setError(status.error || 'همگام‌سازی ناموفق بود');
          }
        } else {
          setSyncing(true);
          const pct = status.progressPct ?? status.progress_pct;
          const eta = status.etaSeconds ?? status.eta_seconds;
          const etaLabel = formatEta(eta);
          const cur = status.currentGame || status.current_game || '';
          const phase = status.phase || '';
          const doneStores = status.doneStores ?? status.done_stores;
          const totalStores = status.totalStores ?? status.total_stores;
          const phaseFa =
            phase === 'discovering'
              ? 'کشف بازی‌های جدید'
              : phase === 'queue'
                ? 'صف فروشگاه‌ها'
                : phase === 'pending'
                  ? 'در صف'
                  : 'همگام‌سازی قیمت';
          const storeBit =
            phase === 'queue' && totalStores != null
              ? `· فروشگاه ${doneStores ?? 0}/${totalStores}`
              : '';
          setMsg(
            [
              `${phaseFa}…`,
              pct != null ? `${pct}%` : '',
              storeBit,
              etaLabel ? `· باقی‌مانده ${etaLabel}` : '',
              cur ? `— ${cur}` : '',
            ]
              .filter(Boolean)
              .join(' ')
          );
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

  const startSync = async (payload, label) => {
    setSyncing(true);
    setMsg(label);
    setError('');
    try {
      let result;
      try {
        result = await adminApi.syncOffers(payload);
      } catch (e) {
        // If previous job is a zombie "busy", force-restart once.
        if (String(e.message || '').includes('در حال اجرا') || e.status === 409) {
          result = await adminApi.syncOffers({ ...payload, force: true });
        } else {
          throw e;
        }
      }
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
    } catch (e) {
      setError(e.message);
      setMsg('');
      setSyncing(false);
    }
  };

  const onSyncAll = () =>
    startSync({}, 'همگام‌سازی صف فروشگاه‌ها شروع شد…');

  const onSyncMissing = () =>
    startSync(
      { missingOnly: true },
      'همگام‌سازی فقط بازی‌های ناموجود شروع شد…'
    );

  const onDiscover = () =>
    startSync({ discoverOnly: true }, 'کشف بازی‌های جدید از فروشگاه‌ها شروع شد…');

  const onSyncGame = (gameId) =>
    startSync({ gameId }, `همگام‌سازی بازی ${gameId} شروع شد…`);

  const pct = job?.progressPct ?? job?.progress_pct;
  const etaLabel = formatEta(job?.etaSeconds ?? job?.eta_seconds);
  const doneStores = job?.doneStores ?? job?.done_stores;
  const totalStores = job?.totalStores ?? job?.total_stores;
  const jobRunning =
    syncing || job?.status === 'running' || job?.status === 'pending';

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
          <button
            type="button"
            className="btn-ghost"
            onClick={onDiscover}
            disabled={jobRunning}
          >
            کشف بازی جدید
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={onSyncMissing}
            disabled={jobRunning}
          >
            فقط ناموجودها
          </button>
          <button
            type="button"
            className="btn-accent"
            onClick={onSyncAll}
            disabled={jobRunning}
          >
            {jobRunning ? 'در حال همگام‌سازی…' : 'بروزرسانی همه'}
          </button>
        </div>
      </div>

      {jobRunning && pct != null ? (
        <div className="admin-sync-progress" aria-live="polite">
          <div className="admin-sync-progress__head">
            <strong>{Number(pct).toLocaleString('fa-IR')}٪</strong>
            {etaLabel ? (
              <span className="muted small">باقی‌مانده {etaLabel}</span>
            ) : (
              <span className="muted small">در حال برآورد زمان…</span>
            )}
          </div>
          <div className="admin-sync-progress__bar">
            <span style={{ width: `${Math.min(100, Number(pct) || 0)}%` }} />
          </div>
          <p className="muted small">
            {totalStores != null
              ? `فروشگاه ${doneStores ?? 0} / ${totalStores}`
              : `${job?.doneGames ?? job?.done_games ?? 0} / ${
                  job?.totalGames ?? job?.total_games ?? '—'
                } بازی`}
            {job?.currentGame || job?.current_game
              ? ` — ${job.currentGame || job.current_game}`
              : ''}
          </p>
        </div>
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
                          disabled={jobRunning}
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
    </div>
  );
}
