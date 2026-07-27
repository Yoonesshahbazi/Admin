import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import { mediaUrl } from '../utils/media';
import ImageUploadField from '../components/ImageUploadField';
import Select from '../components/Select';
import SegmentedTabs from '../components/SegmentedTabs';
import EmptyState from '../components/EmptyState';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';

const EMPTY = {
  id: '',
  store: '',
  banner: '',
  title: '',
  titleFa: '',
  linkUrl: '',
  label: 'اسپانسر',
  contractDate: '',
  durationDays: 10,
  isActive: true,
  sortOrder: 0,
};

const REQ_STATUS = {
  pending: 'در انتظار',
  approved: 'منتشر شده',
  rejected: 'رد شده',
  expired: 'منقضی',
  removed: 'حذف دستی',
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function toForm(ad) {
  return {
    id: ad.id || '',
    store: ad.store || '',
    banner: ad.banner || '',
    title: ad.title || '',
    titleFa: ad.titleFa || '',
    linkUrl: ad.linkUrl || '',
    label: ad.label || 'اسپانسر',
    contractDate: ad.contractDate || todayISO(),
    durationDays: ad.durationDays ?? 10,
    isActive: ad.isActive !== false,
    sortOrder: ad.sortOrder ?? 0,
  };
}

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('fa-IR');
  } catch {
    return value;
  }
}

function formatWhen(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('fa-IR');
  } catch {
    return value;
  }
}

function LiveAdsTab({
  items,
  count,
  page,
  setPage,
  loading,
  stores,
  form,
  setForm,
  editingId,
  busy,
  openCreate,
  openEdit,
  closeForm,
  onSave,
  onDelete,
  onToggle,
  setField,
}) {
  return (
    <>
      <div className="admin-head-actions" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn-accent" onClick={openCreate}>
          تبلیغ جدید
        </button>
      </div>

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>بنر</th>
                  <th>فروشگاه</th>
                  <th>تاریخ قرارداد</th>
                  <th>مدت (روز)</th>
                  <th>پایان</th>
                  <th>وضعیت</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((ad) => (
                  <tr key={ad.id}>
                    <td>
                      {ad.banner ? (
                        <img
                          src={mediaUrl(ad.banner)}
                          alt={ad.titleFa || ad.title}
                          className="admin-thumb-wide"
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <strong>{ad.storeNameFa || ad.storeName || ad.store}</strong>
                      <div className="muted small">
                        <code>{ad.store}</code>
                      </div>
                    </td>
                    <td>{formatDate(ad.contractDate)}</td>
                    <td>{ad.durationDays ?? '—'}</td>
                    <td>{formatDate(ad.endsOn || ad.expiresAt)}</td>
                    <td>
                      {ad.isActive ? (
                        <span className="admin-badge success">فعال</span>
                      ) : (
                        <span className="admin-badge soft">غیرفعال</span>
                      )}
                    </td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button type="button" className="btn-ghost" onClick={() => onToggle(ad)}>
                          {ad.isActive ? 'غیرفعال کن' : 'فعال کن'}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => openEdit(ad)}>
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => onDelete(ad.id)}
                        >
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
              <h3>{editingId ? 'ویرایش تبلیغ اسپانسر' : 'تبلیغ اسپانسر جدید'}</h3>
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
                    placeholder="مثلاً sponsor-halagame"
                  />
                </label>
              )}
              <div className="admin-field">
                <span>فروشگاه</span>
                <Select
                  value={form.store}
                  onChange={(e) => setField('store', e.target.value)}
                  required
                >
                  <option value="">انتخاب فروشگاه</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameFa || s.name} ({s.id})
                    </option>
                  ))}
                </Select>
              </div>
              <ImageUploadField
                label="بنر اسپانسر"
                value={form.banner}
                onChange={(v) => setField('banner', v)}
                folder="sponsors"
                placeholder="/banners/sponsor-….png یا https://…"
                previewClassName="admin-thumb-wide"
                wide
              />
              <label className="admin-field">
                <span>عنوان انگلیسی</span>
                <input
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>عنوان فارسی</span>
                <input
                  value={form.titleFa}
                  onChange={(e) => setField('titleFa', e.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>تاریخ عقد قرارداد</span>
                <input
                  type="date"
                  value={form.contractDate}
                  onChange={(e) => setField('contractDate', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>مدت تبلیغ (روز)</span>
                <input
                  type="number"
                  min={1}
                  value={form.durationDays}
                  onChange={(e) => setField('durationDays', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>برچسب</span>
                <input
                  value={form.label}
                  onChange={(e) => setField('label', e.target.value)}
                  placeholder="اسپانسر"
                />
              </label>
              <label className="admin-field">
                <span>ترتیب نمایش</span>
                <input
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setField('sortOrder', e.target.value)}
                />
              </label>
              <label className="admin-field full">
                <span>لینک خروجی (سایت یا تلگرام — خالی = سایت فروشگاه)</span>
                <input
                  value={form.linkUrl}
                  onChange={(e) => setField('linkUrl', e.target.value)}
                  placeholder="https://coremega.ir یا https://t.me/coremega_game"
                  dir="ltr"
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                وضعیت فعال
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
    </>
  );
}

function RequestsTab({
  items,
  count,
  page,
  setPage,
  loading,
  statusFilter,
  setStatusFilter,
  onApprove,
  onReject,
  onRemove,
}) {
  return (
    <>
      <SegmentedTabs
        ariaLabel="فیلتر وضعیت درخواست"
        value={statusFilter || 'all'}
        onChange={(id) => {
          setStatusFilter(id === 'all' ? '' : id);
          setPage(1);
        }}
        items={[
          { id: 'all', label: 'همه' },
          { id: 'pending', label: 'در انتظار' },
          { id: 'approved', label: 'منتشر شده' },
          { id: 'rejected', label: 'رد شده' },
          { id: 'removed', label: 'حذف دستی' },
          { id: 'expired', label: 'منقضی' },
        ]}
      />

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon="star"
          title="درخواست تبلیغی نیست"
          description="درخواستی در این وضعیت نیست."
        />
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>بنر</th>
                  <th>فروشگاه / عنوان</th>
                  <th>مدت</th>
                  <th>وضعیت</th>
                  <th>انقضا</th>
                  <th>ثبت</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const st = row.status;
                  return (
                    <tr key={row.id}>
                      <td>
                        {row.banner ? (
                          <img
                            src={mediaUrl(row.banner)}
                            alt=""
                            className="admin-thumb-wide"
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <strong>{row.storeNameFa || row.storeName || row.store}</strong>
                        <div>{row.title}</div>
                        <div className="muted small" dir="ltr">
                          {(row.linkUrl || '').slice(0, 56)}
                        </div>
                      </td>
                      <td>{row.durationLabel || row.duration}</td>
                      <td>
                        <span
                          className={
                            st === 'approved'
                              ? 'admin-badge success'
                              : st === 'pending'
                                ? 'admin-badge'
                                : 'admin-badge soft'
                          }
                        >
                          {REQ_STATUS[st] || row.statusLabel || st}
                        </span>
                      </td>
                      <td>{formatWhen(row.expiresAt)}</td>
                      <td>{formatWhen(row.createdAt)}</td>
                      <td className="admin-actions">
                        <div className="admin-actions-inner">
                          {st === 'pending' ? (
                            <>
                              <button
                                type="button"
                                className="btn-accent"
                                onClick={() => onApprove(row.id)}
                              >
                                تایید و انتشار
                              </button>
                              <button
                                type="button"
                                className="btn-ghost"
                                onClick={() => onReject(row.id)}
                              >
                                رد
                              </button>
                            </>
                          ) : null}
                          {st === 'approved' ? (
                            <button
                              type="button"
                              className="btn-danger"
                              onClick={() => onRemove(row.id)}
                            >
                              حذف از سایت
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} count={count} pageSize={ADMIN_PAGE_SIZE} onChange={setPage} />
        </>
      )}
    </>
  );
}

export default function AdminSponsorAds() {
  const { flash } = useAdminAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'requests' ? 'requests' : 'live';

  const [items, setItems] = useState([]);
  const [reqItems, setReqItems] = useState([]);
  const [stores, setStores] = useState([]);
  const [count, setCount] = useState(0);
  const [reqCount, setReqCount] = useState(0);
  const [page, setPage] = useState(1);
  const [reqPage, setReqPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [reqLoading, setReqLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  const setTab = (next) => {
    const p = new URLSearchParams(params);
    if (next === 'requests') p.set('tab', 'requests');
    else p.delete('tab');
    setParams(p, { replace: true });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, storeList] = await Promise.all([
        adminApi.listSponsorAds({ page, page_size: ADMIN_PAGE_SIZE }),
        adminApi.listStores({ page_size: 500 }),
      ]);
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
      setStores(unwrapList(storeList).results);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadRequests = useCallback(async () => {
    setReqLoading(true);
    setError('');
    try {
      const data = await adminApi.listPartnerAdRequests({
        page: reqPage,
        page_size: ADMIN_PAGE_SIZE,
        status: statusFilter || undefined,
      });
      const { results, count: total } = unwrapList(data);
      setReqItems(results);
      setReqCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setReqLoading(false);
    }
  }, [reqPage, statusFilter]);

  useEffect(() => {
    if (tab === 'live') load();
  }, [tab, load]);

  useEffect(() => {
    if (tab === 'requests') loadRequests();
  }, [tab, loadRequests]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY, contractDate: todayISO() });
  };

  const openEdit = (ad) => {
    setEditingId(ad.id);
    setForm(toForm(ad));
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        store: form.store,
        banner: form.banner.trim(),
        title: form.title.trim(),
        titleFa: form.titleFa.trim(),
        linkUrl: form.linkUrl.trim(),
        label: (form.label || 'اسپانسر').trim(),
        contractDate: form.contractDate,
        durationDays: Number(form.durationDays) || 10,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (editingId) {
        await adminApi.updateSponsorAd(editingId, payload);
      } else {
        await adminApi.createSponsorAd({ ...payload, id: form.id.trim() });
      }
      setSuccess(editingId ? 'تبلیغ اسپانسر ذخیره شد.' : 'تبلیغ اسپانسر اضافه شد.');
      flash(editingId ? 'تبلیغ اسپانسر ذخیره شد.' : 'تبلیغ اسپانسر اضافه شد.', 'success');
      closeForm();
      await load();
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(`تبلیغ «${id}» حذف شود؟`)) return;
    try {
      await adminApi.deleteSponsorAd(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onToggle = async (ad) => {
    try {
      await adminApi.toggleSponsorAd(ad.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onApprove = async (id) => {
    if (!window.confirm('این درخواست تایید و روی سایت منتشر شود؟')) return;
    try {
      await adminApi.approvePartnerAdRequest(id);
      setSuccess('درخواست تایید و منتشر شد.');
      flash('درخواست تبلیغ تایید و روی سایت منتشر شد.', 'success');
      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  const onReject = async (id) => {
    const note = window.prompt('دلیل رد (اختیاری):');
    if (note === null) return;
    try {
      await adminApi.rejectPartnerAdRequest(id, { adminNote: note });
      setSuccess('درخواست رد شد.');
      flash('درخواست تبلیغ رد شد.', 'info');
      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  const onRemove = async (id) => {
    if (!window.confirm('بنر از سایت حذف شود (پیش از پایان اعتبار)؟')) return;
    try {
      await adminApi.removePartnerAdRequest(id);
      setSuccess('بنر از سایت حذف شد.');
      flash('بنر از سایت حذف شد.', 'success');
      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>تبلیغ اسپانسر</h2>
          <p className="muted">
            {tab === 'requests'
              ? `${reqCount} درخواست تبلیغ فروشنده‌ها`
              : `بنر صفحهٔ اصلی — پکیج اسپانسر (${count} مورد)`}
          </p>
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="تبلیغ اسپانسر"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'live', label: 'بنرهای فعال' },
          { id: 'requests', label: 'درخواست‌های تبلیغ' },
        ]}
      />

      {error && <div className="admin-alert">{error}</div>}
      {success && <p className="muted">{success}</p>}

      {tab === 'requests' ? (
        <RequestsTab
          items={reqItems}
          count={reqCount}
          page={reqPage}
          setPage={setReqPage}
          loading={reqLoading}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          onApprove={onApprove}
          onReject={onReject}
          onRemove={onRemove}
        />
      ) : (
        <LiveAdsTab
          items={items}
          count={count}
          page={page}
          setPage={setPage}
          loading={loading}
          stores={stores}
          form={form}
          setForm={setForm}
          editingId={editingId}
          busy={busy}
          openCreate={openCreate}
          openEdit={openEdit}
          closeForm={closeForm}
          onSave={onSave}
          onDelete={onDelete}
          onToggle={onToggle}
          setField={setField}
        />
      )}
    </div>
  );
}
