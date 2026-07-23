import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';

const EMPTY = {
  id: '',
  name: '',
  nameFa: '',
  url: '',
  referralParam: 'ref',
  referralCode: 'coremega',
  isActive: true,
  crawlerEnabled: true,
  crawlerKey: '',
  apiBaseUrl: '',
  originUrl: '',
};

function toForm(store) {
  return {
    id: store.id || '',
    name: store.name || '',
    nameFa: store.nameFa || '',
    url: store.url || '',
    referralParam: store.referralParam || 'ref',
    referralCode: store.referralCode || 'coremega',
    isActive: store.isActive !== false,
    crawlerEnabled: store.crawlerEnabled !== false,
    crawlerKey: store.crawlerKey || '',
    apiBaseUrl: store.apiBaseUrl || '',
    originUrl: store.originUrl || '',
  };
}

export default function AdminStores() {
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
      const data = await adminApi.listStores({ page, page_size: ADMIN_PAGE_SIZE });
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

  const openEdit = (store) => {
    setEditingId(store.id);
    setForm(toForm(store));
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
        referralParam: (form.referralParam || 'ref').trim(),
        referralCode: (form.referralCode || '').trim(),
        isActive: form.isActive,
        crawlerEnabled: form.crawlerEnabled,
        crawlerKey: (form.crawlerKey || form.id || '').trim(),
        apiBaseUrl: form.apiBaseUrl.trim(),
        originUrl: form.originUrl.trim(),
      };
      if (editingId) {
        await adminApi.updateStore(editingId, payload);
      } else {
        await adminApi.createStore({ ...payload, id: form.id.trim() });
      }
      setSuccess(editingId ? 'فروشگاه ذخیره شد.' : 'فروشگاه با موفقیت اضافه شد.');
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(`فروشگاه «${id}» و داده‌های وابسته حذف شوند؟`)) return;
    try {
      await adminApi.deleteStore(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>فروشگاه‌ها</h2>
          <p className="muted">{count} فروشگاه</p>
        </div>
        <button type="button" className="btn-accent" onClick={openCreate}>
          فروشگاه جدید
        </button>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {success && <p className="muted">{success}</p>}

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
                  <th>وضعیت</th>
                  <th>کراولر</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <code>{s.id}</code>
                    </td>
                    <td>
                      <strong>{s.nameFa || s.name}</strong>
                      <div className="muted small">{s.name}</div>
                    </td>
                    <td>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noreferrer" className="admin-ext">
                          لینک
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {s.isActive ? (
                        <span className="admin-badge">فعال</span>
                      ) : (
                        <span className="admin-badge soft">غیرفعال</span>
                      )}
                    </td>
                    <td>
                      {s.crawlerEnabled !== false ? (
                        <span className="admin-badge">کرون</span>
                      ) : (
                        <span className="admin-badge soft">خاموش</span>
                      )}
                    </td>
                    <td className="admin-actions">
                      <button type="button" className="btn-ghost" onClick={() => openEdit(s)}>
                        ویرایش
                      </button>
                      <button type="button" className="btn-danger" onClick={() => onDelete(s.id)}>
                        حذف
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

      {form && (
        <div className="admin-modal-backdrop" onClick={closeForm}>
          <form
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={onSave}
          >
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش فروشگاه' : 'فروشگاه جدید'}</h3>
              <button type="button" className="btn-ghost" onClick={closeForm}>
                بستن
              </button>
            </div>

            <div className="admin-form-grid">
              {!editingId && (
                <label className="admin-field">
                  <span>شناسه (slug)</span>
                  <input
                    value={form.id}
                    onChange={(e) => setField('id', e.target.value)}
                    required
                    placeholder="مثلاً yungcenter"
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
                  required
                />
              </label>
              <label className="admin-field full">
                <span>آدرس سایت</span>
                <input
                  value={form.url}
                  onChange={(e) => setField('url', e.target.value)}
                  placeholder="https://"
                />
              </label>
              <label className="admin-field">
                <span>پارامتر رفرال</span>
                <input
                  value={form.referralParam}
                  onChange={(e) => setField('referralParam', e.target.value)}
                  placeholder="ref"
                />
              </label>
              <label className="admin-field">
                <span>کد رفرال</span>
                <input
                  value={form.referralCode}
                  onChange={(e) => setField('referralCode', e.target.value)}
                  placeholder="coremega"
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                فروشگاه فعال
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.crawlerEnabled}
                  onChange={(e) => setField('crawlerEnabled', e.target.checked)}
                />
                عضویت در کراولر / کرون (بازی و ظرفیت‌ها)
              </label>
              <label className="admin-field">
                <span>کلید کراولر</span>
                <input
                  value={form.crawlerKey}
                  onChange={(e) => setField('crawlerKey', e.target.value)}
                  placeholder="خالی = همان شناسه فروشگاه"
                />
              </label>
              <label className="admin-field">
                <span>Origin فروشگاه</span>
                <input
                  value={form.originUrl}
                  onChange={(e) => setField('originUrl', e.target.value)}
                  placeholder="https://example.com"
                />
              </label>
              <label className="admin-field full">
                <span>API جستجو (اختیاری)</span>
                <input
                  value={form.apiBaseUrl}
                  onChange={(e) => setField('apiBaseUrl', e.target.value)}
                  placeholder="https://…/wp-json/wp/v2/product"
                />
              </label>
            </div>

            <div className="admin-modal-actions">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy ? 'ذخیره...' : 'ذخیره'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
