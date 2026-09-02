import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import MoreInfo from '../components/MoreInfo';
import CrawlReplaceDialog from '../components/CrawlReplaceDialog';
import { activeJobsFrom, describeNextCrawl } from '../utils/syncJobs';

const CARDS = [
  { key: 'games', label: 'بازی‌ها', to: '/games' },
  { key: 'syncedGames', label: 'بازی‌های آپدیت‌شده', to: '/synced-games' },
  { key: 'users', label: 'کاربران', to: '/users' },
  { key: 'successfulInvites', label: 'دعوت موفق', to: '/users' },
  { key: 'stores', label: 'فروشگاه‌ها', to: '/stores' },
  { key: 'reviews', label: 'نظرات و رأی‌ها', to: '/reviews' },
  { key: 'offers', label: 'قیمت‌های موجود', to: '/offers' },
  { key: 'publishedReviews', label: 'نظرات منتشرشده', to: '/reviews' },
  { key: 'outboundClicks7d', label: 'کلیک خروجی ۷روز', to: '/clicks' },
];

function formatSyncedAt(iso) {
  if (!iso) return 'هنوز همگام‌سازی نشده';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
}

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [syncMsg, setSyncMsg] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [replaceDialog, setReplaceDialog] = useState(null);
  const [replaceBusy, setReplaceBusy] = useState(false);

  const loadStats = () =>
    adminApi
      .stats()
      .then(setStats)
      .catch((e) => setError(e.message));

  useEffect(() => {
    loadStats();
  }, []);

  const runSync = async (force) => {
    setSyncing(true);
    setError('');
    setSyncMsg('در حال کراول فروشگاه‌ها... این کار ممکن است چند دقیقه طول بکشد.');
    const result = await adminApi.syncOffers(force ? { force: true } : {});
    if (result.status === 'started') {
      const jobId = result.jobId || result.job_id || result.job?.id;
      setSyncMsg(result.detail || 'همگام‌سازی در پس‌زمینه شروع شد.');
      for (let i = 0; i < 40; i += 1) {
        await new Promise((r) => setTimeout(r, 5000));
        const st = await adminApi.syncOffersStatus(jobId ? { job: jobId } : undefined);
        const pct = st.progressPct ?? st.progress_pct;
        const eta = st.etaSeconds ?? st.eta_seconds;
        const cur = st.currentGame || st.current_game || '';
        if (st.status === 'completed') {
          const s = st.summary || {};
          setSyncMsg(
            `همگام‌سازی انجام شد: ${s.offerCount ?? s.offer_count ?? 0} قیمت موجود ` +
              `(upsert=${s.upserted ?? 0}, حذف=${s.deleted ?? 0})`
          );
          await loadStats();
          break;
        }
        if (st.status === 'failed') {
          setError(st.error || 'همگام‌سازی ناموفق بود');
          setSyncMsg('');
          break;
        }
        let etaBit = '';
        if (eta != null && Number(eta) > 0) {
          const m = Math.round(Number(eta) / 60);
          etaBit = m < 60 ? ` · حدود ${m} دقیقه` : ` · حدود ${Math.round(m / 60)} ساعت`;
        }
        setSyncMsg(
          pct != null
            ? `همگام‌سازی… ${pct}%${etaBit}${cur ? ` — ${cur}` : ''}`
            : 'همگام‌سازی در حال اجراست…'
        );
      }
    } else {
      setSyncMsg(
        `همگام‌سازی انجام شد: ${result.offerCount ?? result.offer_count ?? 0} قیمت موجود ` +
          `(upsert=${result.upserted ?? 0}, حذف=${result.deleted ?? 0})`
      );
      await loadStats();
    }
  };

  const onSync = async () => {
    try {
      const status = await adminApi.syncOffersStatus();
      const active = activeJobsFrom(status);
      if (active.length) {
        setReplaceDialog({ active });
        return;
      }
      await runSync(false);
    } catch (e) {
      setError(e.message || 'همگام‌سازی ناموفق بود');
      setSyncMsg('');
    } finally {
      setSyncing(false);
    }
  };

  const onConfirmReplace = async () => {
    setReplaceDialog(null);
    setReplaceBusy(false);
    try {
      await runSync(true);
    } catch (e) {
      setError(e.message || 'همگام‌سازی ناموفق بود');
      setSyncMsg('');
    } finally {
      setSyncing(false);
    }
  };

  if (error && !stats) return <div className="admin-alert">{error}</div>;
  if (!stats) return <p className="muted">در حال دریافت آمار...</p>;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>داشبورد</h2>
          <p className="muted" style={{ margin: 0 }}>
            آخرین همگام‌سازی: {formatSyncedAt(stats.lastSyncedAt)}
            {stats.syncNote ? ` · ${stats.syncNote}` : ''}
          </p>
          <MoreInfo>
            <p>از اینجا وضعیت کاتالوگ را ببینید و قیمت‌ها را یک‌جا بروزرسانی کنید.</p>
            {stats.mediaDurable ? (
              <p>
                ذخیره رسانه پایدار است ({stats.mediaStorage || 'volume'})؛ آپلودهای ادمین بعد از
                دیپلوی باقی می‌مانند.
              </p>
            ) : null}
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-accent" onClick={onSync} disabled={syncing}>
            {syncing ? 'در حال بروزرسانی...' : 'بروزرسانی قیمت‌ها'}
          </button>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {syncMsg && <p className="muted">{syncMsg}</p>}

      {!stats.mediaDurable ? (
        <div className="admin-alert" style={{ marginBottom: '1rem' }}>
          هشدار: ذخیره رسانه پایدار نیست. آپلود کاور/بنر بعد از دیپلوی پاک می‌شود. Volume روی
          مسیر /data یا S3 را فعال کنید.
        </div>
      ) : null}

      <div className="admin-stats">
        {CARDS.map((c) => (
          <Link key={c.key} to={c.to} className="admin-stat-card">
            <span className="admin-stat-value">{stats[c.key] ?? 0}</span>
            <span className="admin-stat-label">{c.label}</span>
          </Link>
        ))}
        <div className="admin-stat-card">
          <span className="admin-stat-value">
            {stats.launchInStock ?? 0}/{stats.launchGames ?? 20}
          </span>
          <span className="admin-stat-label">
            پوشش لانچ ({stats.launchCoverage ?? 0}٪)
          </span>
        </div>
      </div>

      <div className="admin-quick">
        <h3>دسترسی سریع</h3>
        <div className="admin-quick-row">
          <Link className="btn-accent" to="/synced-games">
            بازی‌های آپدیت‌شده
          </Link>
          <Link className="btn-ghost" to="/clicks">
            کلیک‌های خروجی
          </Link>
          <Link className="btn-ghost" to="/users">
            کاربران
          </Link>
          <Link className="btn-ghost" to="/games">
            مدیریت بازی‌ها
          </Link>
          <Link className="btn-ghost" to="/stores">
            مدیریت فروشگاه‌ها
          </Link>
          <Link className="btn-ghost" to="/reviews">
            مدیریت نظرات
          </Link>
        </div>
      </div>
      {replaceDialog ? (
        <CrawlReplaceDialog
          activeJobs={replaceDialog.active}
          nextLabel={describeNextCrawl({ type: 'global' })}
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
