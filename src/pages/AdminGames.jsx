import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { mediaUrl } from '../utils/media';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';

const EMPTY = {
  id: '',
  title: '',
  titleFa: '',
  console: 'playstation',
  platforms: 'ps5',
  releaseYear: '',
  trending: false,
  featured: false,
  score: '',
  legalAccount: true,
  cover: '',
  banner: '',
  description: '',
};

function toForm(game) {
  return {
    id: game.id || '',
    title: game.title || '',
    titleFa: game.titleFa || '',
    console: game.console || 'playstation',
    platforms: Array.isArray(game.platforms) ? game.platforms.join(', ') : '',
    releaseYear: game.releaseYear ?? '',
    trending: Boolean(game.trending),
    featured: Boolean(game.featured),
    score: game.score ?? '',
    legalAccount: game.legalAccount !== false,
    cover: game.cover || '',
    banner: game.banner || '',
    description: game.description || '',
  };
}

function toPayload(form, isCreate) {
  const payload = {
    title: form.title.trim(),
    titleFa: form.titleFa.trim(),
    console: form.console,
    platforms: form.platforms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    releaseYear: form.releaseYear === '' ? null : Number(form.releaseYear),
    trending: form.trending,
    featured: form.featured,
    score: form.score === '' ? null : Number(form.score),
    legalAccount: form.legalAccount,
    cover: form.cover.trim(),
    banner: form.banner.trim(),
    description: form.description.trim(),
  };
  if (isCreate) payload.id = form.id.trim();
  return payload;
}

export default function AdminGames() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [consoleFilter, setConsoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setPage(1);
  }, [q, consoleFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listGames({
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

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (game) => {
    setEditingId(game.id);
    setForm(toForm(game));
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = toPayload(form, !editingId);
      if (editingId) await adminApi.updateGame(editingId, payload);
      else await adminApi.createGame(payload);
      setSuccess(editingId ? 'بازی ذخیره شد.' : 'بازی با موفقیت اضافه شد.');
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(`بازی «${id}» حذف شود؟`)) return;
    try {
      await adminApi.deleteGame(id);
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
          <h2>بازی‌ها</h2>
          <p className="muted">{count} بازی در کاتالوگ</p>
        </div>
        <button type="button" className="btn-accent" onClick={openCreate}>
          بازی جدید
        </button>
      </div>

      <div className="admin-toolbar">
        <input
          placeholder="جستجو عنوان / شناسه..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={consoleFilter} onChange={(e) => setConsoleFilter(e.target.value)}>
          <option value="all">همه کنسول‌ها</option>
          <option value="playstation">PlayStation</option>
          <option value="xbox">Xbox</option>
        </select>
        <button type="button" className="btn-ghost" onClick={load}>
          بروزرسانی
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
                  <th>کاور</th>
                  <th>شناسه</th>
                  <th>عنوان</th>
                  <th>کنسول</th>
                  <th>ویژه</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((g) => (
                  <tr key={g.id}>
                    <td>
                      {g.cover ? (
                        <img
                          src={mediaUrl(g.cover)}
                          alt=""
                          className="admin-thumb"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <code>{g.id}</code>
                    </td>
                    <td>
                      <strong>{g.titleFa || g.title}</strong>
                      <div className="muted small">{g.title}</div>
                    </td>
                    <td>{g.console === 'xbox' ? 'Xbox' : 'PS'}</td>
                    <td>
                      {g.featured && <span className="admin-badge">بنر</span>}
                      {g.trending && <span className="admin-badge soft">ترند</span>}
                    </td>
                    <td className="admin-actions">
                      <button type="button" className="btn-ghost" onClick={() => openEdit(g)}>
                        ویرایش
                      </button>
                      <button type="button" className="btn-danger" onClick={() => onDelete(g.id)}>
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            count={count}
            pageSize={ADMIN_PAGE_SIZE}
            onChange={setPage}
          />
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
              <h3>{editingId ? 'ویرایش بازی' : 'بازی جدید'}</h3>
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
                    placeholder="مثلاً borderlands-4"
                  />
                </label>
              )}
              <label className="admin-field">
                <span>عنوان انگلیسی</span>
                <input
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>عنوان فارسی</span>
                <input
                  value={form.titleFa}
                  onChange={(e) => setField('titleFa', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>کنسول</span>
                <select
                  value={form.console}
                  onChange={(e) => setField('console', e.target.value)}
                >
                  <option value="playstation">PlayStation</option>
                  <option value="xbox">Xbox</option>
                </select>
              </label>
              <label className="admin-field">
                <span>پلتفرم‌ها (با کاما)</span>
                <input
                  value={form.platforms}
                  onChange={(e) => setField('platforms', e.target.value)}
                  placeholder="ps5, ps4"
                />
              </label>
              <label className="admin-field">
                <span>سال انتشار</span>
                <input
                  type="number"
                  value={form.releaseYear}
                  onChange={(e) => setField('releaseYear', e.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>امتیاز</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.score}
                  onChange={(e) => setField('score', e.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>کاور (مسیر/URL)</span>
                <input
                  value={form.cover}
                  onChange={(e) => setField('cover', e.target.value)}
                  placeholder="/covers/ps-example.jpg یا https://..."
                />
                {form.cover && (
                  <img
                    src={mediaUrl(form.cover)}
                    alt=""
                    className="admin-thumb"
                    style={{ marginTop: 8 }}
                  />
                )}
              </label>
              <label className="admin-field">
                <span>بنر (مسیر/URL)</span>
                <input
                  value={form.banner}
                  onChange={(e) => setField('banner', e.target.value)}
                />
              </label>
              <label className="admin-field full">
                <span>توضیحات</span>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setField('featured', e.target.checked)}
                />
                در کاروسل ویژه
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.trending}
                  onChange={(e) => setField('trending', e.target.checked)}
                />
                ترندینگ
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.legalAccount}
                  onChange={(e) => setField('legalAccount', e.target.checked)}
                />
                اکانت قانونی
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
