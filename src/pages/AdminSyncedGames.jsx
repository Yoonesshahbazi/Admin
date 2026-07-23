import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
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

  const onSyncAll = async () => {
    setSyncing(true);
    setMsg('کراول ۲۴ساعته / همگام‌سازی در پس‌زمینه شروع شد...');
    setError('');
    try {
      const result = await adminApi.syncOffers({});
      setMsg(result.detail || 'شروع شد. چند دقیقه بعد لیست را تازه‌سازی کنید.');
      setTimeout(() => load(), 20000);
    } catch (e) {
      setError(e.message);
      setMsg('');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بازی‌های آپدیت‌شده</h2>
          <p className="muted">
            بازی‌هایی که کراولر قیمت/موجودی آن‌ها را از فروشگاه‌ها به‌روز کرده (دارای offer زنده)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
            تازه‌سازی
          </button>
          <button type="button" className="btn-accent" onClick={onSyncAll} disabled={syncing}>
            {syncing ? '...' : 'بروزرسانی همه'}
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجوی بازی..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={consoleFilter} onChange={(e) => setConsoleFilter(e.target.value)}>
          <option value="all">همه کنسول‌ها</option>
          <option value="playstation">PlayStation</option>
          <option value="xbox">Xbox</option>
        </select>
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
                  <th>فروشگاه‌ها</th>
                  <th>ظرفیت‌ها</th>
                  <th>تعداد قیمت</th>
                  <th>آخرین آپدیت کراول</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="muted">
                      هنوز بازی آپدیت‌شده‌ای نیست. همگام‌سازی را اجرا کنید.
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
                    <td>{(g.stores || []).join('، ') || '—'}</td>
                    <td>{(g.capacities || []).map((c) => `c${c}`).join('، ') || '—'}</td>
                    <td>
                      {g.offerCount ?? 0}
                      <span className="muted"> · {g.storeCount ?? 0} فروشگاه</span>
                    </td>
                    <td>{formatDate(g.lastSyncedAt)}</td>
                    <td>
                      <Link className="btn-ghost" to={`/offers?game=${encodeURIComponent(g.id)}`}>
                        قیمت‌ها
                      </Link>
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
