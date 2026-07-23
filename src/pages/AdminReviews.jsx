import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';

const EMPTY = {
  storeId: '',
  author: '',
  rating: 5,
  text: '',
  date: '',
  isPublished: true,
};

export default function AdminReviews() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [stores, setStores] = useState([]);
  const [storeFilter, setStoreFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [storeFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page, page_size: ADMIN_PAGE_SIZE };
      if (storeFilter) query.store = storeFilter;
      const [reviews, storeList] = await Promise.all([
        adminApi.listReviews(query),
        adminApi.listStores({ page_size: 500 }),
      ]);
      const { results, count: total } = unwrapList(reviews);
      setItems(results);
      setCount(total);
      setStores(unwrapList(storeList).results);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [storeFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY,
      storeId: stores[0]?.id || '',
    });
  };

  const openEdit = (review) => {
    setEditingId(review.id);
    setForm({
      storeId: review.storeId,
      author: review.author || '',
      rating: review.rating || 5,
      text: review.text || '',
      date: review.date || '',
      isPublished: review.isPublished !== false,
    });
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        storeId: form.storeId,
        author: form.author.trim(),
        rating: Number(form.rating),
        text: form.text.trim(),
        date: form.date.trim(),
        isPublished: form.isPublished,
      };
      if (editingId) await adminApi.updateReview(editingId, payload);
      else await adminApi.createReview(payload);
      closeForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('این نظر حذف شود؟')) return;
    try {
      await adminApi.deleteReview(id);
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
          <h2>نظرات فروشگاه‌ها</h2>
          <p className="muted">{count} نظر</p>
        </div>
        <button type="button" className="btn-accent" onClick={openCreate} disabled={!stores.length}>
          نظر جدید
        </button>
      </div>

      <div className="admin-toolbar">
        <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
          <option value="">همه فروشگاه‌ها</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nameFa || s.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn-ghost" onClick={load}>
          بروزرسانی
        </button>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>فروشگاه</th>
                  <th>نویسنده</th>
                  <th>امتیاز</th>
                  <th>متن</th>
                  <th>وضعیت</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.storeName || r.storeId}</td>
                    <td>
                      <strong>{r.author}</strong>
                      {r.date && <div className="muted small">{r.date}</div>}
                    </td>
                    <td>{r.rating}/5</td>
                    <td className="admin-clip">{r.text}</td>
                    <td>
                      {r.isPublished ? (
                        <span className="admin-badge">منتشر</span>
                      ) : (
                        <span className="admin-badge soft">پیش‌نویس</span>
                      )}
                    </td>
                    <td className="admin-actions">
                      <button type="button" className="btn-ghost" onClick={() => openEdit(r)}>
                        ویرایش
                      </button>
                      <button type="button" className="btn-danger" onClick={() => onDelete(r.id)}>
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
              <h3>{editingId ? 'ویرایش نظر' : 'نظر جدید'}</h3>
              <button type="button" className="btn-ghost" onClick={closeForm}>
                بستن
              </button>
            </div>

            <div className="admin-form-grid">
              <label className="admin-field">
                <span>فروشگاه</span>
                <select
                  value={form.storeId}
                  onChange={(e) => setField('storeId', e.target.value)}
                  required
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameFa || s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>نویسنده</span>
                <input
                  value={form.author}
                  onChange={(e) => setField('author', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>امتیاز (1 تا 5)</span>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={form.rating}
                  onChange={(e) => setField('rating', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>تاریخ نمایشی</span>
                <input
                  value={form.date}
                  onChange={(e) => setField('date', e.target.value)}
                  placeholder="مثلاً ۲ هفته پیش"
                />
              </label>
              <label className="admin-field full">
                <span>متن نظر</span>
                <textarea
                  rows={4}
                  value={form.text}
                  onChange={(e) => setField('text', e.target.value)}
                  required
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setField('isPublished', e.target.checked)}
                />
                منتشر شود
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
