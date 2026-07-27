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
import ImageUploadField from '../components/ImageUploadField';

const EMPTY = {
  nameFa: '',
  name: '',
  username: '',
  deliveryDays: '',
  address: '',
  logo: '',
  enabled: true,
  referralParam: 'ref',
  referralCode: 'coremega',
  storeId: '',
  channelId: null,
};

function slugStoreId(username) {
  const base = String(username || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `tg-${base || 'telegram'}`.slice(0, 64);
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
        const chunks = await Promise.all(
          tgStores.slice(0, 8).map((s) =>
            adminApi.listOffers({ page: 1, page_size: 50, store: s.id }).then((data) => {
              const { results } = unwrapList(data);
              return results;
            })
          )
        );
        const merged = chunks.flat();
        setOffers(merged.slice(0, ADMIN_PAGE_SIZE));
        setOffersCount(merged.length);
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
    if (tab === 'inventory') loadOffers();
  }, [tab, loadOffers]);

  useEffect(() => {
    setOffersPage(1);
  }, [storeFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY });
  };

  const openEdit = async (ch) => {
    setEditingId(ch.id);
    setBusy(true);
    setError('');
    try {
      let store = null;
      if (ch.storeId) {
        store = await adminApi.getStore(ch.storeId);
      }
      setForm({
        nameFa: store?.nameFa || store?.name_fa || ch.storeName || ch.title || '',
        name: store?.name || ch.title || ch.username || '',
        username: ch.username || '',
        deliveryDays:
          store?.deliveryDays != null
            ? String(store.deliveryDays)
            : store?.delivery_days != null
              ? String(store.delivery_days)
              : '',
        address: store?.address || '',
        logo: store?.logo || '',
        enabled: ch.enabled !== false,
        referralParam: store?.referralParam || store?.referral_param || 'ref',
        referralCode:
          store?.referralCode || store?.referral_code || 'coremega',
        storeId: ch.storeId || '',
        channelId: ch.id,
      });
    } catch (err) {
      setError(err.message || 'بارگذاری فروشگاه ناموفق بود');
      setForm({
        ...EMPTY,
        nameFa: ch.storeName || ch.title || '',
        name: ch.title || ch.username || '',
        username: ch.username || '',
        enabled: ch.enabled !== false,
        storeId: ch.storeId || '',
        channelId: ch.id,
      });
    } finally {
      setBusy(false);
    }
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const username = form.username.trim().replace(/^@/, '');
      if (!username) throw new Error('آی‌دی تلگرام الزامی است.');
      const nameFa = form.nameFa.trim();
      const name = form.name.trim() || nameFa;
      if (!nameFa) throw new Error('نام فارسی فروشگاه الزامی است.');

      const tgUrl = `https://t.me/${username}`;
      const storePayload = {
        name,
        nameFa,
        storeKind: 'physical',
        telegramUrl: tgUrl,
        url: tgUrl,
        deliveryDays: form.deliveryDays ? Number(form.deliveryDays) : null,
        address: (form.address || '').trim(),
        logo: (form.logo || '').trim(),
        isActive: true,
        crawlerEnabled: false,
        referralParam: (form.referralParam || 'ref').trim(),
        referralCode: (form.referralCode || 'coremega').trim(),
        telegramChannelUsername: username,
        telegramChannelEnabled: form.enabled !== false,
      };

      if (editingId && form.storeId) {
        await adminApi.updateStore(form.storeId, storePayload);
        await adminApi.updateTelegramChannel(editingId, {
          title: nameFa,
          enabled: form.enabled !== false,
        });
        setSuccess('فروشگاه حضوری به‌روزرسانی شد.');
      } else {
        const storeId = slugStoreId(username);
        await adminApi.createStore({ ...storePayload, id: storeId });
        setSuccess(
          'فروشگاه حضوری اضافه شد. از این به بعد در /crawl_telegram و همگام‌سازی قابل کراول است.'
        );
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
    if (
      !window.confirm(
        `فروشگاه/کانال @${ch.username} حذف شود؟\n(موجودی قیمت‌های قبلی ممکن است باقی بماند)`
      )
    ) {
      return;
    }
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
          <h2>فروشگاه‌های حضوری (تلگرام)</h2>
          <MoreInfo>
            فروشگاه حضوری جدید را با نام، آی‌دی تلگرام، زمان تحویل، آدرس و لوگو
            ثبت کنید. بعد از ذخیره، کراولر تلگرام (ربات /crawl_telegram و دکمه
            همگام‌سازی) می‌تواند موجودی را از کانال عمومی t.me بخواند.
          </MoreInfo>
        </div>
        <div className="admin-actions-inner">
          <button type="button" className="btn-ghost" onClick={onSyncAll} disabled={busy}>
            همگام‌سازی همه
          </button>
          <button type="button" className="btn-accent" onClick={openCreate}>
            فروشگاه حضوری جدید
          </button>
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="بخش فروشگاه حضوری تلگرام"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'channels', label: 'فروشگاه‌ها', icon: 'shop', count: count || null },
          {
            id: 'inventory',
            label: 'موجودی بازی‌ها',
            icon: 'prices',
            count: offersCount || null,
          },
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
              تازه‌سازی
            </button>
            <Link className="btn-ghost" to="/offers">
              قیمت‌ها
            </Link>
          </div>
          {offersLoading ? (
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
                    </tr>
                  </thead>
                  <tbody>
                    {offers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="admin-empty-cell">
                          <EmptyState
                            variant="table"
                            icon="prices"
                            title="موجودی نیست"
                            description="اول همگام‌سازی کانال را بزنید."
                          />
                        </td>
                      </tr>
                    ) : (
                      offers.map((o) => (
                        <tr key={o.id}>
                          <td>{o.gameTitle || o.game_title || o.gameId || '—'}</td>
                          <td>{o.storeName || o.store_name || o.storeId || '—'}</td>
                          <td>Z{o.capacityId ?? o.capacity_id ?? o.capacity ?? '—'}</td>
                          <td>{formatPrice(o.price)}</td>
                          <td>{o.inStock || o.in_stock ? 'بله' : 'خیر'}</td>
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
              ) : null}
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
                  <th>فروشگاه</th>
                  <th>آی‌دی تلگرام</th>
                  <th>وضعیت کراول</th>
                  <th>آخرین همگام‌سازی</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="shop"
                        title="فروشگاه حضوری ثبت نشده"
                        description="با «فروشگاه حضوری جدید» شروع کنید."
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((ch) => (
                    <tr key={ch.id}>
                      <td>
                        <strong>{ch.storeName || ch.title || ch.username}</strong>
                        {ch.storeId ? (
                          <div className="muted small">
                            <code>{ch.storeId}</code>
                          </div>
                        ) : null}
                      </td>
                      <td dir="ltr">@{ch.username}</td>
                      <td>
                        <span className="admin-badge soft">
                          {statusLabel(ch.lastStatus || ch.last_status)}
                        </span>
                        {ch.enabled === false ? (
                          <div className="muted small">غیرفعال</div>
                        ) : null}
                      </td>
                      <td>
                        {formatDate(ch.lastCrawledAt || ch.last_crawled_at)}
                        {(ch.lastNote || ch.last_note) && (
                          <div className="muted small admin-clip">
                            {ch.lastNote || ch.last_note}
                          </div>
                        )}
                      </td>
                      <td className="admin-actions">
                        <div className="admin-actions-inner">
                          <button
                            type="button"
                            className="btn-accent"
                            disabled={busy}
                            onClick={() => onSyncOne(ch)}
                          >
                            کراول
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
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => openEdit(ch)}
                          >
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
              <h3>
                {editingId ? 'ویرایش فروشگاه حضوری' : 'فروشگاه حضوری جدید'}
              </h3>
              <ModalCloseButton onClick={closeForm} />
            </div>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>نام فارسی فروشگاه</span>
                <input
                  value={form.nameFa}
                  onChange={(e) => setField('nameFa', e.target.value)}
                  required
                  placeholder="مثلاً گیم پردایس"
                />
              </label>
              <label className="admin-field">
                <span>نام انگلیسی فروشگاه</span>
                <input
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Game Paradise"
                  dir="ltr"
                />
              </label>
              <label className="admin-field full">
                <span>آی‌دی تلگرام کانال (بدون @)</span>
                <input
                  value={form.username}
                  onChange={(e) => setField('username', e.target.value)}
                  required
                  disabled={!!editingId}
                  placeholder="gameparadise_official"
                  dir="ltr"
                />
                <span className="muted small">
                  کانال باید عمومی باشد تا کراولر بتواند از t.me/s/… بخواند.
                </span>
              </label>
              <label className="admin-field">
                <span>مدت زمان تحویل (روز)</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={form.deliveryDays}
                  onChange={(e) => setField('deliveryDays', e.target.value)}
                  placeholder="مثلاً ۲"
                />
              </label>
              <label className="admin-field full">
                <span>آدرس حضوری</span>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder="آدرس فروشگاه برای نمایش به مشتری"
                />
              </label>
              <ImageUploadField
                label="لوگو فروشگاه"
                value={form.logo}
                onChange={(v) => setField('logo', v)}
                folder="stores"
                placeholder="/stores/….png یا https://…"
                previewClassName="admin-thumb"
              />
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.enabled !== false}
                  onChange={(e) => setField('enabled', e.target.checked)}
                />
                فعال برای کراول تلگرام
              </label>
              <label className="admin-field">
                <span>پارامتر رفرال</span>
                <input
                  value={form.referralParam || 'ref'}
                  onChange={(e) => setField('referralParam', e.target.value)}
                  placeholder="ref"
                />
              </label>
              <label className="admin-field">
                <span>کد رفرال</span>
                <input
                  value={form.referralCode || 'coremega'}
                  onChange={(e) => setField('referralCode', e.target.value)}
                  placeholder="coremega"
                />
              </label>
              <p className="muted small admin-field full">
                هنگام خروج کاربر از کورمگا، این کد به لینک تلگرام/سایت اضافه
                می‌شود و کلیک در پنل «کلیک‌ها» ثبت می‌گردد.
              </p>
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy ? '...' : editingId ? 'ذخیره تغییرات' : 'ثبت فروشگاه'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
