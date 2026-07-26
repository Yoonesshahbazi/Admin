import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Select from '../components/Select';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';

const EMPTY = {
  gameId: '',
  storeId: '',
  capacity: 2,
  price: '',
  inStock: true,
  productUrl: '',
  productTitle: '',
};

function formatPrice(n) {
  if (n == null) return '—';
  return Number(n).toLocaleString('fa-IR');
}

export default function AdminOffers() {
  const [params] = useSearchParams();
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [games, setGames] = useState([]);
  const [stores, setStores] = useState([]);
  const [capacities, setCapacities] = useState([]);
  const [gameFilter, setGameFilter] = useState(params.get('game') || '');
  const [storeFilter, setStoreFilter] = useState(params.get('store') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  const loadMeta = useCallback(async () => {
    const [g, s, c] = await Promise.all([
      adminApi.listGames({ page_size: 500 }),
      adminApi.listStores({ page_size: 500 }),
      adminApi.listCapacities(),
    ]);
    setGames(unwrapList(g).results);
    setStores(unwrapList(s).results);
    setCapacities(Array.isArray(c) ? c : c.results || []);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [gameFilter, storeFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page, page_size: ADMIN_PAGE_SIZE };
      if (gameFilter) query.game = gameFilter;
      if (storeFilter) query.store = storeFilter;
      const data = await adminApi.listOffers(query);
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [gameFilter, storeFilter, page]);

  useEffect(() => {
    loadMeta().catch((e) => setError(e.message));
  }, [loadMeta]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY,
      gameId: games[0]?.id || '',
      storeId: stores[0]?.id || '',
      capacity: capacities[0]?.id || 2,
    });
  };

  const openEdit = (offer) => {
    setEditingId(offer.id);
    setForm({
      gameId: offer.gameId,
      storeId: offer.storeId,
      capacity: offer.capacity,
      price: offer.price ?? '',
      inStock: offer.inStock !== false,
      productUrl: offer.productUrl || '',
      productTitle: offer.productTitle || '',
    });
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        gameId: form.gameId,
        storeId: form.storeId,
        capacity: Number(form.capacity),
        price: Number(form.price),
        inStock: form.inStock,
        productUrl: form.productUrl.trim(),
        productTitle: form.productTitle.trim(),
      };
      if (editingId) await adminApi.updateOffer(editingId, payload);
      else await adminApi.createOffer(payload);
      setSuccess(editingId ? 'قیمت ذخیره شد.' : 'قیمت با موفقیت اضافه شد.');
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('این قیمت حذف شود؟')) return;
    try {
      await adminApi.deleteOffer(id);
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
          <h2>قیمت‌ها / موجودی</h2>
          <p className="muted">{count} رکورد</p>
        </div>
        <button
          type="button"
          className="btn-accent"
          onClick={openCreate}
          disabled={!games.length || !stores.length}
        >
          قیمت جدید
        </button>
      </div>

      <div className="admin-toolbar">
        <Select value={gameFilter} onChange={(e) => setGameFilter(e.target.value)}>
          <option value="">همه بازی‌ها</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.titleFa || g.title}
            </option>
          ))}
        </Select>
        <Select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
          <option value="">همه فروشگاه‌ها</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nameFa || s.name}
            </option>
          ))}
        </Select>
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
                  <th>بازی</th>
                  <th>فروشگاه</th>
                  <th>ظرفیت</th>
                  <th>قیمت</th>
                  <th>موجودی</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="prices"
                        title="قیمتی یافت نشد"
                        description="قیمتی با این فیلتر پیدا نشد."
                      />
                    </td>
                  </tr>
                ) : null}
                {items.map((o) => (
                  <tr key={o.id}>
                    <td>{o.gameTitle || o.gameId}</td>
                    <td>{o.storeName || o.storeId}</td>
                    <td>{o.capacity}</td>
                    <td>{formatPrice(o.price)} تومان</td>
                    <td>
                      {o.inStock ? (
                        <span className="admin-badge">موجود</span>
                      ) : (
                        <span className="admin-badge soft">ناموجود</span>
                      )}
                    </td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">                      <button type="button" className="btn-ghost" onClick={() => openEdit(o)}>
                        ویرایش
                      </button>
                      <button type="button" className="btn-danger" onClick={() => onDelete(o.id)}>
                        حذف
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

      {form && (
        <ModalSheet onClose={closeForm}>
          <form className="admin-modal" onSubmit={onSave}>
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش قیمت' : 'قیمت جدید'}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>

            <div className="admin-form-grid">
              <div className="admin-field">
                <span>بازی</span>
                <Select
                  value={form.gameId}
                  onChange={(e) => setField('gameId', e.target.value)}
                  required
                  disabled={Boolean(editingId)}
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.titleFa || g.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="admin-field">
                <span>فروشگاه</span>
                <Select
                  value={form.storeId}
                  onChange={(e) => setField('storeId', e.target.value)}
                  required
                  disabled={Boolean(editingId)}
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameFa || s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="admin-field">
                <span>ظرفیت</span>
                <Select
                  value={form.capacity}
                  onChange={(e) => setField('capacity', e.target.value)}
                  required
                  disabled={Boolean(editingId)}
                >
                  {(capacities.length ? capacities : [{ id: 1 }, { id: 2 }, { id: 3 }]).map(
                    (c) => (
                      <option key={c.id} value={c.id}>
                        {c.label || `ظرفیت ${c.id}`}
                      </option>
                    )
                  )}
                </Select>
              </div>
              <label className="admin-field">
                <span>قیمت (تومان)</span>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field full">
                <span>عنوان محصول</span>
                <input
                  value={form.productTitle}
                  onChange={(e) => setField('productTitle', e.target.value)}
                />
              </label>
              <label className="admin-field full">
                <span>لینک محصول</span>
                <input
                  value={form.productUrl}
                  onChange={(e) => setField('productUrl', e.target.value)}
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.inStock}
                  onChange={(e) => setField('inStock', e.target.checked)}
                />
                موجود است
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
        </ModalSheet>
      )}
    </div>
  );
}
