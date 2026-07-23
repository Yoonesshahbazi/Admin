import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

const EMPTY = {
  id: '',
  name: '',
  nameFa: '',
  url: '',
  isActive: true,
};

function toForm(store) {
  return {
    id: store.id || '',
    name: store.name || '',
    nameFa: store.nameFa || '',
    url: store.url || '',
    isActive: store.isActive !== false,
  };
}

export default function AdminStores() {
  const [items, setItems] = useState([]);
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
      const data = await adminApi.listStores();
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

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
        isActive: form.isActive,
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
          <p className="muted">{items.length} فروشگاه</p>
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
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>شناسه</th>
                <th>نام</th>
                <th>آدرس</th>
                <th>وضعیت</th>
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
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                فروشگاه فعال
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
