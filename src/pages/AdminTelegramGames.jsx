import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';

const EMPTY = {
  username: '',
  title: '',
  enabled: true,
  sortOrder: 0,
};

function toForm(ch) {
  return {
    username: ch.username || '',
    title: ch.title || '',
    enabled: ch.enabled !== false,
    sortOrder: ch.sortOrder ?? 0,
  };
}

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('fa-IR');
  } catch {
    return value;
  }
}

function statusLabel(status) {
  if (status === 'ok') return 'موفق';
  if (status === 'empty') return 'خالی';
  if (status === 'error') return 'خطا';
  return status || '—';
}

export default function AdminTelegramGames() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listTelegramChannels({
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
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (ch) => {
    setEditingId(ch.id);
    setForm(toForm(ch));
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        username: form.username.trim().replace(/^@/, ''),
        title: form.title.trim(),
        enabled: form.enabled,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (editingId) {
        await adminApi.updateTelegramChannel(editingId, payload);
        setSuccess('کانال به‌روزرسانی شد.');
      } else {
        await adminApi.createTelegramChannel(payload);
        setSuccess('کانال اضافه شد.');
      }
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (ch) => {
    if (!window.confirm(`کانال @${ch.username} حذف شود؟`)) return;
    setBusy(true);
    try {
      await adminApi.deleteTelegramChannel(ch.id);
      await load();
    } catch (err) {
      setError(err.message || 'حذف ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onSyncOne = async (ch) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.syncTelegramChannel(ch.id);
      setSuccess(
        res.ok
          ? `همگام‌سازی @${ch.username}: ${res.games || 0} بازی`
          : `خطا: ${res.error || 'ناموفق'}`
      );
      await load();
    } catch (err) {
      setError(err.message || 'همگام‌سازی ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onSyncAll = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.syncAllTelegramChannels();
      setSuccess(
        `همگام‌سازی همه: ${res.channels || 0} کانال، ${res.games || 0} بازی`
      );
      await load();
    } catch (err) {
      setError(err.message || 'همگام‌سازی ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بازی‌های تلگرامی</h2>
          <MoreInfo>
            کانال‌های عمومی فروش حضوری از پیش‌نمایش t.me خوانده می‌شوند و موجودی
            ظرفیت Z1/Z2/Z3 به‌صورت فروشگاه حضوری ذخیره می‌شود.
          </MoreInfo>
        </div>
        <div className="admin-actions-inner">
          <button type="button" className="btn-ghost" onClick={onSyncAll} disabled={busy}>
            همگام‌سازی همه
          </button>
          <button type="button" className="btn-accent" onClick={openCreate}>
            کانال جدید
          </button>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {success && <div className="admin-alert admin-alert-ok">{success}</div>}

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>یوزرنیم</th>
                  <th>عنوان</th>
                  <th>فروشگاه</th>
                  <th>فعال</th>
                  <th>آخرین کراول</th>
                  <th>وضعیت</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="sync"
                        title="هنوز کانالی ثبت نشده"
                        description="کانال عمومی فروش را اضافه کنید یا همگام‌سازی را بزنید تا پیش‌فرض‌ها ساخته شوند."
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((ch) => (
                    <tr key={ch.id}>
                      <td>
                        <a
                          href={ch.telegramUrl || `https://t.me/${ch.username}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          @{ch.username}
                        </a>
                      </td>
                      <td>
                        <strong>{ch.title || ch.username}</strong>
                      </td>
                      <td>
                        <code>{ch.storeId || '—'}</code>
                        {ch.storeName ? (
                          <div className="muted small">{ch.storeName}</div>
                        ) : null}
                      </td>
                      <td>{ch.enabled !== false ? 'بله' : 'خیر'}</td>
                      <td>{formatDate(ch.lastCrawledAt)}</td>
                      <td>
                        <div>{statusLabel(ch.lastStatus)}</div>
                        {ch.lastNote ? (
                          <div className="muted small">{ch.lastNote}</div>
                        ) : null}
                      </td>
                      <td className="admin-actions">
                        <div className="admin-actions-inner">
                          <button
                            type="button"
                            className="btn-ghost"
                            disabled={busy}
                            onClick={() => onSyncOne(ch)}
                          >
                            همگام‌سازی
                          </button>
                          <button type="button" className="btn-ghost" onClick={() => openEdit(ch)}>
                            ویرایش
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => onDelete(ch)}
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={page} count={count} pageSize={ADMIN_PAGE_SIZE} onChange={setPage} />
        </>
      )}

      {form && (
        <ModalSheet onClose={closeForm}>
          <form className="admin-modal" onSubmit={onSave}>
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش کانال تلگرام' : 'کانال تلگرام جدید'}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>یوزرنیم کانال</span>
                <input
                  value={form.username}
                  onChange={(e) => setField('username', e.target.value)}
                  required
                  disabled={!!editingId}
                  placeholder="مثلاً gameparadise_official"
                />
              </label>
              <label className="admin-field">
                <span>عنوان نمایشی</span>
                <input
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="نام فروشگاه"
                />
              </label>
              <label className="admin-field">
                <span>ترتیب</span>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setField('sortOrder', e.target.value)}
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setField('enabled', e.target.checked)}
                />
                فعال برای کراول
              </label>
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy ? '...' : 'ذخیره'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
