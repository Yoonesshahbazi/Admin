import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';

const CARDS = [
  { key: 'games', label: 'بازی‌ها', to: '/games' },
  { key: 'syncedGames', label: 'بازی‌های آپدیت‌شده', to: '/synced-games' },
  { key: 'users', label: 'کاربران', to: '/users' },
  { key: 'stores', label: 'فروشگاه‌ها', to: '/stores' },
  { key: 'reviews', label: 'نظرات', to: '/reviews' },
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

  const loadStats = () =>
    adminApi
      .stats()
      .then(setStats)
      .catch((e) => setError(e.message));

  useEffect(() => {
    loadStats();
  }, []);

  const onSync = async () => {
    setSyncing(true);
    setError('');
    setSyncMsg('در حال کراول فروشگاه‌ها... این کار ممکن است چند دقیقه طول بکشد.');
    try {
      const result = await adminApi.syncOffers({});
      if (result.status === 'started') {
        setSyncMsg(result.detail || 'همگام‌سازی در پس‌زمینه شروع شد.');
        // poll stats a few times
        for (let i = 0; i < 8; i += 1) {
          await new Promise((r) => setTimeout(r, 15000));
          await loadStats();
        }
        setSyncMsg('اگر تاریخ همگام‌سازی عوض شد، بروزرسانی تمام شده است.');
      } else {
        setSyncMsg(
          `همگام‌سازی انجام شد: ${result.offerCount ?? result.offer_count ?? 0} قیمت موجود ` +
            `(upsert=${result.upserted ?? 0}, حذف=${result.deleted ?? 0})`
        );
        await loadStats();
      }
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
          <p className="muted">خلاصه وضعیت کاتالوگ و محتوا</p>
        </div>
        <button type="button" className="btn-accent" onClick={onSync} disabled={syncing}>
          {syncing ? 'در حال بروزرسانی...' : 'بروزرسانی قیمت‌ها'}
        </button>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {syncMsg && <p className="muted">{syncMsg}</p>}
      <p className="muted" style={{ marginTop: 0 }}>
        آخرین همگام‌سازی: {formatSyncedAt(stats.lastSyncedAt)}
        {stats.syncNote ? ` · ${stats.syncNote}` : ''}
      </p>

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
    </div>
  );
}
