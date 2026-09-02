import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { mediaUrl } from '../utils/media';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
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

  const setPassword = async (user) => {
    const password = window.prompt(`رمز جدید برای «${user.username}» را وارد کن:`);
    if (!password) return;
    if (password.length < 6) {
      setError('رمز باید حداقل ۶ کاراکتر باشد.');
      return;
    }
    setBusyId(user.id);
    setMsg('');
    setError('');
    try {
      const data = await adminApi.setUserPassword(user.id, password);
      setMsg(data.message || 'رمز کاربر به‌روز شد.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const refreshToken = async (user) => {
    if (!window.confirm(`توکن کاربر «${user.username}» عوض شود؟ نشست فعلی او باطل می‌شود.`)) {
      return;
    }
    setBusyId(user.id);
    setMsg('');
    setError('');
    try {
      const data = await adminApi.refreshUserToken(user.id);
      const token = data.token || '';
      setItems((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, token } : u))
      );
      setMsg(data.message || 'توکن به‌روز شد.');
      if (token) {
        try {
          await navigator.clipboard.writeText(token);
          setMsg((data.message || 'توکن به‌روز شد.') + ' (کپی شد)');
        } catch {
          setMsg(data.message || 'توکن به‌روز شد. برای کپی از دکمه کپی استفاده کنید.');
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const copyToken = async (token) => {
    if (!token) {
      setMsg('ابتدا «به‌روز توکن» را بزنید تا توکن صادر شود.');
      return;
    }
    try {
      await navigator.clipboard.writeText(token);
      setMsg('توکن کپی شد.');
    } catch {
      setMsg('کپی در کلیپبورد ممکن نشد. دوباره تلاش کنید.');
    }
  };

  const copyRef = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setMsg(`کد دعوت «${code}» کپی شد.`);
    } catch {
      setMsg(code);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>کاربران</h2>
          <MoreInfo>
            آواتار، کد دعوت، دعوت‌کننده و تعداد دعوت موفق را ببینید. توکن فقط با دکمه
            «به‌روز توکن» تازه می‌شود.
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
            تازه‌سازی
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجو نام کاربری، تلفن، کد دعوت..."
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
                  <th>آواتار</th>
                  <th>کاربر</th>
                  <th>تلفن</th>
                  <th>کد دعوت</th>
                  <th>دعوت‌کننده</th>
                  <th>دعوت موفق</th>
                  <th>توکن</th>
                  <th>عضویت</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={9} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="user"
                        title="کاربری یافت نشد"
                        description="عبارت جستجو را عوض کن یا فیلتر را بردار."
                      />
                    </td>
                  </tr>
                )}
                {items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.avatar ? (
                        <img
                          src={mediaUrl(u.avatar)}
                          alt=""
                          className="admin-user-avatar"
                          width={40}
                          height={40}
                        />
                      ) : (
                        <span className="admin-avatar">
                          {(u.username || '?')[0].toUpperCase()}
                        </span>
                      )}
                    </td>
                    <td>
                      <strong>{u.username}</strong>
                      {u.isStaff && <span className="muted"> · staff</span>}
                      <div className="muted small">
                        {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                      </div>
                    </td>
                    <td dir="ltr">{u.phone || '—'}</td>
                    <td dir="ltr">
                      {u.referralCode ? (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => copyRef(u.referralCode)}
                          title="کپی کد"
                        >
                          <code>{u.referralCode}</code>
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {u.referredByUsername ? (
                        <span>
                          @{u.referredByUsername}
                          {u.referredById != null ? (
                            <span className="muted"> #{u.referredById}</span>
                          ) : null}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <strong>{u.successfulInvites ?? 0}</strong>
                    </td>
                    <td>
                      {u.token ? (
                        <>
                          <code title="توکن تازه صادرشده">{`${u.token.slice(0, 10)}…`}</code>
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ marginRight: 6 }}
                            onClick={() => copyToken(u.token)}
                          >
                            کپی
                          </button>
                        </>
                      ) : (
                        <span className="muted" title="برای صدور توکن، به‌روز توکن را بزنید">
                          —
                        </span>
                      )}
                    </td>
                    <td>
                      <div>{formatDate(u.dateJoined)}</div>
                      <div className="muted small">ورود: {formatDate(u.lastLogin)}</div>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={busyId === u.id}
                          onClick={() => setPassword(u)}
                        >
                          {busyId === u.id ? '...' : 'تنظیم رمز'}
                        </button>
                        <button
                          type="button"
                          className="btn-accent"
                          disabled={busyId === u.id}
                          onClick={() => refreshToken(u)}
                        >
                          {busyId === u.id ? '...' : 'به‌روز توکن'}
                        </button>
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
