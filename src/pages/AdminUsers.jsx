import { useCallback, useEffect, useState } from 'react';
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

export default function AdminUsers() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [includeStaff, setIncludeStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setPage(1);
  }, [q, includeStaff]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listUsers({
        q: q.trim() || undefined,
        includeStaff: includeStaff ? '1' : undefined,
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
  }, [q, includeStaff, page]);

  useEffect(() => {
    load();
  }, [load]);

  const refreshToken = async (user) => {
    if (!window.confirm(`توکن کاربر «${user.username}» عوض شود؟ نشست فعلی او باطل می‌شود.`)) {
      return;
    }
    setBusyId(user.id);
    setMsg('');
    setError('');
    try {
      const data = await adminApi.refreshUserToken(user.id);
      setItems((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, token: data.token } : u))
      );
      setMsg(data.message || 'توکن به‌روز شد.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const copyToken = async (token) => {
    try {
      await navigator.clipboard.writeText(token);
      setMsg('توکن کپی شد.');
    } catch {
      setMsg(token);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>کاربران</h2>
          <p className="muted">کاربران ثبت‌نام‌شده و توکن احراز هویت فعلی آن‌ها</p>
        </div>
        <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
          تازه‌سازی
        </button>
      </div>

      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجو نام کاربری، نام، تلفن..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label className="admin-check">
          <input
            type="checkbox"
            checked={includeStaff}
            onChange={(e) => setIncludeStaff(e.target.checked)}
          />
          نمایش ادمین‌ها
        </label>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {msg && <p className="muted">{msg}</p>}
      {loading ? (
        <p className="muted">در حال دریافت کاربران...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>شناسه</th>
                  <th>نام کاربری</th>
                  <th>نام</th>
                  <th>تلفن</th>
                  <th>توکن</th>
                  <th>عضویت</th>
                  <th>آخرین ورود</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="muted">
                      کاربری یافت نشد.
                    </td>
                  </tr>
                )}
                {items.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>
                      <strong>{u.username}</strong>
                      {u.isStaff && <span className="muted"> · staff</span>}
                    </td>
                    <td>
                      {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                    </td>
                    <td dir="ltr">{u.phone || '—'}</td>
                    <td>
                      <code title={u.token}>{u.token ? `${u.token.slice(0, 12)}…` : '—'}</code>
                      {u.token && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ marginRight: 6 }}
                          onClick={() => copyToken(u.token)}
                        >
                          کپی
                        </button>
                      )}
                    </td>
                    <td>{formatDate(u.dateJoined)}</td>
                    <td>{formatDate(u.lastLogin)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-accent"
                        disabled={busyId === u.id}
                        onClick={() => refreshToken(u)}
                      >
                        {busyId === u.id ? '...' : 'به‌روز توکن'}
                      </button>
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
