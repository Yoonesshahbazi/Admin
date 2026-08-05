import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';

const EMPTY = {
  id: '',
  name: '',
  nameFa: '',
  url: '',
  feedUrl: '',
  isActive: true,
  sortOrder: 0,
};

function toForm(site) {
  return {
    id: site.id || '',
    name: site.name || '',
    nameFa: site.nameFa || '',
    url: site.url || '',
    feedUrl: site.feedUrl || '',
    isActive: site.isActive !== false,
    sortOrder: site.sortOrder ?? 0,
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

export default function AdminTrustedSites() {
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
      const data = await adminApi.listTrustedSites({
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

  const openEdit = (site) => {
    setEditingId(site.id);
    setForm(toForm(site));
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        name: form.name.trim(),
        nameFa: form.nameFa.trim(),
        url: form.url.trim(),
        feedUrl: form.feedUrl.trim(),
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (editingId) {
        await adminApi.updateTrustedSite(editingId, payload);
        setSuccess('سایت معتبر به‌روزرسانی شد.');
      } else {
        await adminApi.createTrustedSite({ ...payload, id: form.id.trim() });
        setSuccess('سایت معتبر اضافه شد.');
      }
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(`سایت «${id}» حذف شود؟`)) return;
    setBusy(true);
    try {
      await adminApi.deleteTrustedSite(id);
      await load();
    } catch (err) {
      setError(err.message || 'حذف ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onCrawl = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.crawlBlog({ perSite: 1 });
      setSuccess(res.detail || 'کراول بلاگ شروع شد. چند دقیقه بعد رفرش کنید.');
    } catch (err) {
      setError(err.message || 'کراول ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>کراول بلاگ (گزینه اول)</h2>
          <MoreInfo>
            مسیر اصلی بلاگ سایت. فقط خبرهایی که با بازی کاتالوگ (نام / فرانچایز / نسخه)
            جور باشند وارد می‌شوند؛ بقیه رد می‌شوند. هر ۵ ساعت کراول خودکار، یا دکمهٔ
            «کراول الان».
          </MoreInfo>
        </div>
        <div className="admin-actions-inner">
          <button type="button" className="btn-ghost" onClick={onCrawl} disabled={busy}>
            کراول الان
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError('');
              setSuccess('');
              try {
                const res = await adminApi.reformatBlog({ limit: 200 });
                setSuccess(`ساختار زومجی اعمال شد (${res.updated || 0} مطلب).`);
              } catch (err) {
                setError(err.message || 'بازنویسی ساختار ناموفق بود');
              } finally {
                setBusy(false);
              }
            }}
          >
            بازآرایی ساختار زومجی
          </button>
          <button type="button" className="btn-accent" onClick={openCreate}>
            سایت جدید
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
                  <th>شناسه</th>
                  <th>نام</th>
                  <th>آدرس</th>
                  <th>فعال</th>
                  <th>آخرین کراول</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="blog"
                        title="هنوز سایتی ثبت نشده"
                        description="هنوز منبعی ثبت نشده است."
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <code>{s.id}</code>
                      </td>
                      <td>
                        <strong>{s.nameFa || s.name}</strong>
                        <div className="muted small">{s.name}</div>
                      </td>
                      <td>
                        <a href={s.url} target="_blank" rel="noreferrer">
                          {s.url}
                        </a>
                      </td>
                      <td>{s.isActive !== false ? 'بله' : 'خیر'}</td>
                      <td>{formatDate(s.lastCrawledAt)}</td>
                      <td className="admin-actions">
                        <div className="admin-actions-inner">
                          <button type="button" className="btn-ghost" onClick={() => openEdit(s)}>
                            ویرایش
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => onDelete(s.id)}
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
              <h3>{editingId ? 'ویرایش سایت معتبر' : 'سایت معتبر جدید'}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>
            <div className="admin-form-grid">
              {!editingId && (
                <label className="admin-field">
                  <span>شناسه (slug)</span>
                  <input
                    value={form.id}
                    onChange={(e) => setField('id', e.target.value)}
                    required
                    placeholder="مثلاً polygon"
                  />
                </label>
              )}
              <label className="admin-field">
                <span>نام انگلیسی</span>
                <input
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>نام فارسی</span>
                <input
                  value={form.nameFa}
                  onChange={(e) => setField('nameFa', e.target.value)}
                />
              </label>
              <label className="admin-field full">
                <span>آدرس سایت</span>
                <input
                  value={form.url}
                  onChange={(e) => setField('url', e.target.value)}
                  required
                  placeholder="https://..."
                />
              </label>
              <label className="admin-field full">
                <span>آدرس فید RSS (اختیاری)</span>
                <input
                  value={form.feedUrl}
                  onChange={(e) => setField('feedUrl', e.target.value)}
                  placeholder="اگر خالی باشد از RSS پیش‌فرض/گوگل‌نیوز استفاده می‌شود"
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
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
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
