import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';
import SegmentedTabs from '../components/SegmentedTabs';
import Select from '../components/Select';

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

function formatPrice(n) {
  if (n == null) return '—';
  return Number(n).toLocaleString('fa-IR');
}

function statusLabel(status) {
  if (status === 'ok') return 'موفق';
  if (status === 'empty') return 'خالی';
  if (status === 'error') return 'خطا';
  return status || '—';
}

export default function AdminTelegramGames() {
  const [tab, setTab] = useState('channels');
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  const [offers, setOffers] = useState([]);
  const [offersCount, setOffersCount] = useState(0);
  const [offersPage, setOffersPage] = useState(1);
  const [offersLoading, setOffersLoading] = useState(false);
  const [storeFilter, setStoreFilter] = useState('');

  const tgStores = useMemo(
    () =>
      items
        .filter((ch) => ch.storeId)
        .map((ch) => ({
          id: ch.storeId,
          label: ch.storeName || ch.title || ch.username,
        })),
    [items]
  );

  const loadChannels = useCallback(async () => {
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

  const loadOffers = useCallback(async () => {
    if (!tgStores.length && !storeFilter) {
      setOffers([]);
      setOffersCount(0);
      return;
    }
    setOffersLoading(true);
    setError('');
    try {
      // If a specific store is selected, filter by it; else fetch per store and merge first page.
      if (storeFilter) {
        const data = await adminApi.listOffers({
          page: offersPage,
          page_size: ADMIN_PAGE_SIZE,
          store: storeFilter,
        });
        const { results, count: total } = unwrapList(data);
        setOffers(results);
        setOffersCount(total);
      } else {
        // Load first page of each telegram store (capped) for overview
        const chunks = await Promise.all(
          tgStores.slice(0, 8).map((s) =>
            adminApi.listOffers({ page: 1, page_size: 50, store: s.id }).then((data) => {
              const { results, count: total } = unwrapList(data);
              return { results, total, storeId: s.id };
            })
          )
        );
        const merged = chunks.flatMap((c) => c.results || []);
        merged.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
        setOffers(merged.slice(0, ADMIN_PAGE_SIZE));
        setOffersCount(chunks.reduce((sum, c) => sum + (c.total || 0), 0));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setOffersLoading(false);
    }
  }, [tgStores, storeFilter, offersPage]);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    if (tab === 'inventory' && items.length) {
      loadOffers();
    }
  }, [tab, items, loadOffers]);

  useEffect(() => {
    setOffersPage(1);
  }, [storeFilter]);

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
      await loadChannels();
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
      await loadChannels();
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
      await loadChannels();
      if (tab === 'inventory') await loadOffers();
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
      await loadChannels();
      setTab('inventory');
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
          <h2>کانال تلگرام حضوری</h2>
          <MoreInfo>
            اینجا کانال‌های t.me فروش حضوری را اضافه، ویرایش یا حذف کنید.
            بعد از ذخیره، همگام‌سازی موجودی ظرفیت‌ها را بزنید. تب «موجودی»
            قیمت‌های ذخیره‌شده را نشان می‌دهد.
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

      <SegmentedTabs
        ariaLabel="بخش بازی‌های تلگرامی"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'channels', label: 'کانال‌ها', icon: 'sync', count: count || null },
          { id: 'inventory', label: 'موجودی بازی‌ها', icon: 'prices', count: offersCount || null },
        ]}
      />

      {error && <div className="admin-alert">{error}</div>}
      {success && <div className="admin-alert admin-alert-ok">{success}</div>}

      {tab === 'inventory' ? (
        <>
          <div className="admin-actions-inner" style={{ marginBottom: '0.75rem' }}>
            <Select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              aria-label="فیلتر فروشگاه"
            >
              <option value="">همه فروشگاه‌های تلگرامی</option>
              {tgStores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.id})
                </option>
              ))}
            </Select>
            <button
              type="button"
              className="btn-ghost"
              disabled={offersLoading || busy}
              onClick={() => loadOffers()}
            >
              تازه‌سازی موجودی
            </button>
          </div>

          {loading || offersLoading ? (
            <p className="muted">در حال بارگذاری موجودی...</p>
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
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {offers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="admin-empty-cell">
                          <EmptyState
                            variant="table"
                            icon="prices"
                            title="هنوز موجودی تلگرامی نیست"
                            description="اول همگام‌سازی کانال‌ها را بزنید تا قیمت‌ها وارد شوند."
                          />
                        </td>
                      </tr>
                    ) : (
                      offers.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <strong>{o.productTitle || o.gameTitle || o.gameId}</strong>
                            <div className="muted small">
                              <code>{o.gameId}</code>
                            </div>
                          </td>
                          <td>
                            {o.storeName || o.storeId}
                            <div className="muted small">
                              <code>{o.storeId}</code>
                            </div>
                          </td>
                          <td>{o.capacity ?? o.capacityId ?? '—'}</td>
                          <td>{formatPrice(o.price)}</td>
                          <td>{o.inStock !== false ? 'موجود' : 'ناموجود'}</td>
                          <td className="admin-actions">
                            <Link className="btn-ghost" to={`/offers?store=${o.storeId || ''}`}>
                              در قیمت‌ها
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {storeFilter ? (
                <Pagination
                  page={offersPage}
                  count={offersCount}
                  pageSize={ADMIN_PAGE_SIZE}
                  onChange={setOffersPage}
                />
              ) : (
                <p className="muted small">
                  برای صفحه‌بندی کامل، یک فروشگاه را از فیلتر بالا انتخاب کنید. مجموع تقریبی:{' '}
                  {offersCount.toLocaleString('fa-IR')} آفر
                </p>
              )}
            </>
          )}
        </>
      ) : loading ? (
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
                          {ch.storeId ? (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => {
                                setStoreFilter(ch.storeId);
                                setTab('inventory');
                              }}
                            >
                              موجودی
                            </button>
                          ) : null}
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
