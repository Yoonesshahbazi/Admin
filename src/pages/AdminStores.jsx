import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import ImageUploadField from '../components/ImageUploadField';
import Select from '../components/Select';
import SegmentedTabs from '../components/SegmentedTabs';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';
import CrawlProgressBar from '../components/CrawlProgressBar';
import CrawlReplaceDialog from '../components/CrawlReplaceDialog';
import {
  activeJobsFrom,
  describeCrawlJob,
  describeNextCrawl,
  globalActiveJob,
  jobForStore,
  jobStoreId,
} from '../utils/syncJobs';
import {
  deriveStoreCrawlFields,
  normalizeHttpUrl,
} from '../utils/storeCrawlFields';

const EMPTY = {
  id: '',
  name: '',
  nameFa: '',
  url: '',
  telegramUrl: '',
  instagramUrl: '',
  logo: '',
  referralParam: 'ref',
  referralCode: 'COREMEGA',
  affiliateEnabled: false,
  showCodeOnSite: false,
  userDiscountPercent: '0',
  commissionPercent: '0',
  holdDays: '14',
  contractStatus: 'draft',
  settlementNotes: '',
  postbackSecret: '',
  isActive: true,
  storeKind: 'online',
  deliveryDays: '',
  address: '',
  crawlerEnabled: true,
  crawlerKey: '',
  apiBaseUrl: '',
  originUrl: '',
  telegramChannelId: null,
  telegramChannelUsername: '',
  telegramChannelEnabled: true,
};

const CONSOLE_LABELS = {
  ps4: 'PS4',
  ps5: 'PS5',
  xbox_series_x: 'Xbox Series X',
  nintendo_switch: 'Nintendo Switch',
};

const STATUS_LABELS = {
  pending: 'در انتظار',
  contacted: 'تماس گرفته‌شده',
  activated: 'فعال‌شده',
  rejected: 'رد شده',
};

function toForm(store) {
  return {
    id: store.id || '',
    name: store.name || '',
    nameFa: store.nameFa || '',
    url: store.url || '',
    telegramUrl: store.telegramUrl || store.telegram_url || '',
    instagramUrl: store.instagramUrl || store.instagram_url || '',
    logo: store.logo || '',
    referralParam: store.referralParam || 'ref',
    referralCode: store.referralCode || 'COREMEGA',
    affiliateEnabled: Boolean(store.affiliateEnabled ?? store.affiliate_enabled),
    showCodeOnSite: Boolean(store.showCodeOnSite ?? store.show_code_on_site),
    userDiscountPercent: String(
      store.userDiscountPercent ?? store.user_discount_percent ?? '0',
    ),
    commissionPercent: String(
      store.commissionPercent ?? store.commission_percent ?? '0',
    ),
    holdDays: String(store.holdDays ?? store.hold_days ?? '14'),
    contractStatus: store.contractStatus || store.contract_status || 'draft',
    settlementNotes: store.settlementNotes || store.settlement_notes || '',
    postbackSecret: store.postbackSecret || '',
    isActive: store.isActive !== false,
    storeKind: store.storeKind || 'online',
    deliveryDays:
      store.deliveryDays != null && store.deliveryDays !== ''
        ? String(store.deliveryDays)
        : store.delivery_days != null
          ? String(store.delivery_days)
          : '',
    address: store.address || '',
    likesCount: store.likesCount ?? store.likes_count ?? 0,
    crawlerEnabled: store.crawlerEnabled !== false,
    crawlerKey: store.crawlerKey || '',
    apiBaseUrl: store.apiBaseUrl || '',
    originUrl: store.originUrl || '',
    telegramChannelId:
      store.telegramChannelId ?? store.telegram_channel_id ?? null,
    telegramChannelUsername:
      store.telegramChannelUsername ||
      store.telegram_channel_username ||
      '',
    telegramChannelEnabled:
      store.telegramChannelEnabled ??
      store.telegram_channel_enabled ??
      true,
  };
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
}

function PartnerAccessModal({ storeId, storeLabel, onClose }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [logo, setLogo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [existing, setExisting] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await adminApi.getPartnerAccess(storeId);
        if (cancelled) return;
        setExisting(data);
        setLogo(data.logo || '');
        if (data.username) setUsername(data.username);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await adminApi.createPartnerAccess(storeId, {
        username: username.trim(),
        password,
        logo: logo.trim(),
        resetInvite: true,
      });
      setResult(data);
      setExisting({ exists: true, ...data });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
  };

  return (
    <ModalSheet onClose={onClose}>
      <form className="admin-modal" onSubmit={onSubmit}>
        <div className="admin-modal-head">
          <h3>دسترسی پنل فروشنده — {storeLabel}</h3>
          <ModalCloseButton onClick={onClose} />
        </div>
        {error && <div className="admin-alert">{error}</div>}
        <MoreInfo>
          یوزرنیم و پسورد را تعریف کنید، سپس لینک پنل را برای فروشنده بفرستید (پیامک /
          شبکه‌های اجتماعی / ایمیل).
        </MoreInfo>
        <div className="admin-form-grid">
          <div className="admin-field full">
            <ImageUploadField
              label="لوگوی فروشگاه (اجباری)"
              folder="stores"
              value={logo}
              onChange={setLogo}
            />
          </div>
          <label className="admin-field">
            <span>نام کاربری</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              dir="ltr"
              autoComplete="off"
            />
          </label>
          <label className="admin-field">
            <span>رمز عبور</span>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              dir="ltr"
              autoComplete="new-password"
            />
          </label>
        </div>
        {result?.panelUrl || result?.panel_url ? (
          <div className="admin-alert" style={{ marginTop: '1rem', borderColor: 'var(--accent)' }}>
            <p>
              <strong>لینک پنل:</strong>{' '}
              <span dir="ltr">{result.panelUrl || result.panel_url}</span>
            </p>
            <p>
              <strong>یوزر:</strong> <span dir="ltr">{result.username}</span>
              {' · '}
              <strong>رمز:</strong> <span dir="ltr">{result.password}</span>
            </p>
            <button
              type="button"
              className="btn-ghost"
              onClick={() =>
                copy(
                  `پنل فروشگاه کورمگا\n${result.panelUrl || result.panel_url}\nuser: ${result.username}\npass: ${result.password}`
                )
              }
            >
              کپی متن ارسال
            </button>
          </div>
        ) : existing?.panelUrl || existing?.panel_url ? (
          <p className="muted small" style={{ marginTop: '0.75rem' }}>
            لینک فعلی:{' '}
            <span dir="ltr">{existing.panelUrl || existing.panel_url}</span>
          </p>
        ) : null}
        <div className="admin-modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            بستن
          </button>
          <button type="submit" className="btn-accent" disabled={busy}>
            {busy ? '...' : existing?.exists ? 'به‌روزرسانی دسترسی' : 'ایجاد دسترسی و لینک'}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}

function PartnerImportsTab() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listPartnerImports({
        status: statusFilter,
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
  }, [page, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openPreview = async (row) => {
    setPreviewLoading(true);
    setError('');
    try {
      const data = await adminApi.getPartnerImport(row.id);
      setPreview(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  const canApproveImport = (row) =>
    row?.canApprove === true ||
    row?.can_approve === true ||
    row?.partnershipActivated === true ||
    row?.partnership_activated === true;

  const companyLabel = (row) =>
    row?.companyName ||
    row?.company_name ||
    row?.storeName ||
    row?.store_name ||
    row?.store_id ||
    'فروشگاه';

  const onApprove = async (row) => {
    if (!canApproveImport(row)) {
      setError(
        `انتشار اکسل «${companyLabel(row)}» ممکن نیست: ابتدا درخواست همکاری همین فروشگاه را در تب «درخواست همکاری» فعال/تایید کنید.`
      );
      return;
    }
    if (
      !window.confirm(
        `تایید اکسل و انتشار روی سایت کورمگا با نام «${companyLabel(row)}»؟\n(فقط بعد از تایید درخواست همکاری)`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setError('');
    try {
      const res = await adminApi.approvePartnerImport(row.id);
      const publishedAs =
        res.companyName || res.company_name || companyLabel(row);
      setMsg(
        `منتشر شد با نام «${publishedAs}» — بازی=${res.games ?? '—'} · پیشنهاد=${res.offersUpserted ?? res.offers_upserted ?? '—'}`
      );
      setPreview(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const onReject = async (row) => {
    const note = window.prompt('دلیل رد (اختیاری):', '') || '';
    setBusyId(row.id);
    try {
      await adminApi.rejectPartnerImport(row.id, { note });
      setMsg('رد شد.');
      setPreview(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h3 className="admin-section-title">اکسل فروشنده‌ها</h3>
          <MoreInfo>
            ترتیب الزامی: ۱) تایید/فعال‌سازی درخواست همکاری → ۲) تایید اکسل → انتشار روی
            سایت با نام همان شرکت. بدون درخواست فعال‌شده، دکمه تایید غیرفعال است.
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
            تازه‌سازی
          </button>
        </div>
      </div>
      <div className="admin-toolbar">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="pending">در انتظار</option>
          <option value="approved">تاییدشده</option>
          <option value="rejected">ردشده</option>
          <option value="all">همه</option>
        </Select>
        <span className="muted">{count} مورد</span>
      </div>
      {error && <div className="admin-alert">{error}</div>}
      {msg && <p className="muted">{msg}</p>}
      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>فروشگاه / شرکت</th>
                  <th>درخواست همکاری</th>
                  <th>فایل</th>
                  <th>ردیف</th>
                  <th>وضعیت اکسل</th>
                  <th>تاریخ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="shop"
                        title="ایمپورتی ثبت نشده"
                        description="اکسلی برای بررسی وجود ندارد."
                      />
                    </td>
                  </tr>
                )}
                {items.map((r) => {
                  const partnershipOk = canApproveImport(r);
                  const pStatus =
                    r.partnershipStatus || r.partnership_status || 'بدون درخواست';
                  return (
                  <tr key={r.id}>
                    <td>
                      <strong>{companyLabel(r)}</strong>
                      <div className="muted small" dir="ltr">
                        {r.storeId || r.store_id}
                      </div>
                    </td>
                    <td>
                      {partnershipOk ? (
                        <span className="muted">فعال‌شده ✓</span>
                      ) : (
                        <span style={{ color: 'var(--danger, #c0392b)' }}>
                          {pStatus === 'بدون درخواست'
                            ? 'بدون درخواست فعال'
                            : `تایید نشده (${pStatus})`}
                        </span>
                      )}
                    </td>
                    <td>{r.fileName || r.file_name || '—'}</td>
                    <td>{r.rowCount ?? r.row_count ?? '—'}</td>
                    <td>{r.status}</td>
                    <td>{formatDate(r.createdAt || r.created_at)}</td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={previewLoading}
                          onClick={() => openPreview(r)}
                        >
                          مشاهده اکسل
                        </button>
                        {r.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              className="btn-accent"
                              disabled={busyId === r.id || !partnershipOk}
                              title={
                                partnershipOk
                                  ? 'تایید و انتشار با نام شرکت'
                                  : 'ابتدا درخواست همکاری را فعال کنید'
                              }
                              onClick={() => onApprove(r)}
                            >
                              تایید
                            </button>
                            <button
                              type="button"
                              className="btn-ghost"
                              disabled={busyId === r.id}
                              onClick={() => onReject(r)}
                            >
                              رد
                            </button>
                          </>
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

      {preview ? (
        <ModalSheet onClose={() => setPreview(null)}>
          <div
            className="admin-modal"
            style={{ maxWidth: 920, width: 'min(920px, 96vw)' }}
          >
            <div className="admin-modal-head">
              <h3>
                مشاهده اکسل — {preview.storeName || preview.store_name} (
                {(preview.rows || []).length} ردیف)
              </h3>
              <ModalCloseButton onClick={() => setPreview(null)} />
            </div>
            <p className="muted small">
              فایل: {preview.fileName || preview.file_name || '—'} · وضعیت اکسل:{' '}
              {preview.status} · درخواست همکاری:{' '}
              {canApproveImport(preview)
                ? 'فعال‌شده ✓'
                : preview.partnershipStatus ||
                  preview.partnership_status ||
                  'بدون درخواست فعال'}
            </p>
            {!canApproveImport(preview) && preview.status === 'pending' ? (
              <div className="admin-alert">
                قبل از انتشار اکسل، درخواست همکاری «{companyLabel(preview)}» را در تب
                درخواست همکاری فعال کنید.
              </div>
            ) : null}
            <div className="admin-table-wrap" style={{ maxHeight: '55vh', overflow: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>نام بازی</th>
                    <th>کنسول</th>
                    <th>ظرفیت ۱</th>
                    <th>ظرفیت ۲</th>
                    <th>ظرفیت ۳</th>
                  </tr>
                </thead>
                <tbody>
                  {(preview.rows || []).map((row, idx) => {
                    const byCap = Object.fromEntries(
                      (row.offers || []).map((o) => [o.capacity, o.price])
                    );
                    return (
                      <tr key={`${row.title}-${idx}`}>
                        <td>{row.title}</td>
                        <td>{row.console}</td>
                        <td>{byCap[1] ? Number(byCap[1]).toLocaleString('fa-IR') : '—'}</td>
                        <td>{byCap[2] ? Number(byCap[2]).toLocaleString('fa-IR') : '—'}</td>
                        <td>{byCap[3] ? Number(byCap[3]).toLocaleString('fa-IR') : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {preview.status === 'pending' ? (
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busyId === preview.id}
                  onClick={() => onReject(preview)}
                >
                  رد
                </button>
                <button
                  type="button"
                  className="btn-accent"
                  disabled={busyId === preview.id || !canApproveImport(preview)}
                  title={
                    canApproveImport(preview)
                      ? `انتشار با نام ${companyLabel(preview)}`
                      : 'ابتدا درخواست همکاری را فعال کنید'
                  }
                  onClick={() => onApprove(preview)}
                >
                  تایید و انتشار
                </button>
              </div>
            ) : null}
          </div>
        </ModalSheet>
      ) : null}
    </>
  );
}

function ActiveStoresTab() {
  const { flash } = useAdminAuth();
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [kindFilter, setKindFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [agreementBusy, setAgreementBusy] = useState(false);
  const [activeJobs, setActiveJobs] = useState([]);
  const [replaceDialog, setReplaceDialog] = useState(null);
  const [replaceBusy, setReplaceBusy] = useState(false);
  const [stoppingId, setStoppingId] = useState(null);
  const [success, setSuccess] = useState('');
  const [partnerStore, setPartnerStore] = useState(null);
  const pollRef = useRef(null);
  const wasRunningRef = useRef(false);

  useEffect(() => {
    setPage(1);
  }, [kindFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listStores({
        page,
        page_size: ADMIN_PAGE_SIZE,
        isActive: '1',
        kind: kindFilter !== 'all' ? kindFilter : undefined,
      });
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, kindFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const stopPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const refreshJobs = useCallback(async () => {
    try {
      const status = await adminApi.syncOffersStatus();
      const active = activeJobsFrom(status);
      setActiveJobs(active);
      if (!active.length) stopPoll();
      return active;
    } catch {
      return [];
    }
  }, []);

  const ensurePoll = useCallback(() => {
    if (pollRef.current) return;
    pollRef.current = setInterval(() => {
      refreshJobs();
    }, 4000);
  }, [refreshJobs]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const active = await refreshJobs();
      if (!cancelled && active.length) ensurePoll();
    })();
    return () => {
      cancelled = true;
      stopPoll();
    };
  }, [refreshJobs, ensurePoll]);

  useEffect(() => {
    const running = activeJobs.length > 0;
    if (wasRunningRef.current && !running) {
      flash('کراول تمام شد.', 'success');
      load();
    }
    wasRunningRef.current = running;
  }, [activeJobs, flash, load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (store) => {
    setEditingId(store.id);
    setForm(toForm(store));
  };

  const closeForm = () => {
    if (busy) return;
    setForm(null);
  };

  const downloadAffiliateAgreement = async () => {
    if (!editingId || agreementBusy) return;
    setAgreementBusy(true);
    try {
      const data = await adminApi.getAffiliateAgreement(editingId);
      const md = data?.markdown || '';
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `affiliate-${editingId}.md`;
      a.click();
      URL.revokeObjectURL(url);
      flash('پیش‌نویس قرارداد دانلود شد.', 'success');
    } catch (err) {
      flash(err.message || 'دانلود قرارداد ناموفق بود.', 'error');
    } finally {
      setAgreementBusy(false);
    }
  };

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const name = form.name.trim() || form.nameFa.trim();
      const nameFa = form.nameFa.trim() || form.name.trim();
      if (!name || !nameFa) {
        throw new Error('نام انگلیسی و فارسی الزامی است.');
      }
      if (!editingId && !(form.id || '').trim()) {
        throw new Error('شناسه (slug) الزامی است.');
      }
      const storeKind = form.storeKind || 'online';
      const storeId = (editingId || form.id || '').trim();
      const crawl = deriveStoreCrawlFields({
        storeId,
        storeKind,
        url: form.url,
      });
      const payload = {
        name,
        nameFa,
        url: crawl.url,
        telegramUrl: normalizeHttpUrl(form.telegramUrl || ''),
        instagramUrl: normalizeHttpUrl(form.instagramUrl || ''),
        logo: (form.logo || '').trim(),
        isActive: form.isActive,
        storeKind,
        deliveryDays: form.deliveryDays
          ? Number(form.deliveryDays)
          : null,
        address: (form.address || '').trim(),
        crawlerEnabled:
          storeKind === 'physical' ? false : form.crawlerEnabled,
        crawlerKey: crawl.crawlerKey,
        apiBaseUrl: normalizeHttpUrl(form.apiBaseUrl || ''),
        originUrl: crawl.originUrl,
      };
      if (storeKind === 'physical') {
        if (!(form.url || '').trim()) {
          throw new Error('برای فروشگاه حضوریِ سایت‌دار، آدرس سایت الزامی است.');
        }
        if (!(form.address || '').trim()) {
          throw new Error('آدرس حضوری الزامی است.');
        }
        // Telegram crawl channel is managed in «فروشگاه حضوری تلگرام» menu.
      }
      const contractStatus = form.contractStatus || 'draft';
      const affiliateOn = contractStatus === 'active';
      payload.referralParam = (form.referralParam || 'ref').trim() || 'ref';
      payload.referralCode = (form.referralCode || '').trim();
      payload.postbackSecret = (form.postbackSecret || '').trim();
      payload.contractStatus = contractStatus;
      payload.affiliateEnabled = affiliateOn;
      payload.showCodeOnSite = affiliateOn && Boolean(form.showCodeOnSite);
      const discount = Number(form.userDiscountPercent);
      const commission = Number(form.commissionPercent);
      payload.userDiscountPercent =
        affiliateOn && form.showCodeOnSite && Number.isFinite(discount) ? discount : 0;
      payload.commissionPercent =
        affiliateOn && Number.isFinite(commission) ? commission : 0;
      // hold / settlement: مدل نگه می‌دارد؛ در فرم ساده نمی‌گیریم
      payload.holdDays = Number(form.holdDays) > 0 ? Number(form.holdDays) : 14;
      payload.settlementNotes = (form.settlementNotes || '').trim();
      if ((form.storeKind || 'online') === 'online' && !payload.url) {
        throw new Error('برای فروشگاه آنلاین، آدرس سایت الزامی است (مثلاً https://shop.ir).');
      }
      if (editingId) {
        await adminApi.updateStore(editingId, payload);
      } else {
        await adminApi.createStore({ ...payload, id: form.id.trim() });
      }
      setSuccess(editingId ? 'فروشگاه ذخیره شد.' : 'فروشگاه با موفقیت اضافه شد.');
      flash(editingId ? 'فروشگاه ذخیره شد.' : 'فروشگاه با موفقیت اضافه شد.', 'success');
      closeForm();
      await load();
    } catch (err) {
      const msg = err.message || 'ذخیره ناموفق بود';
      setError(msg);
      flash(msg, 'error');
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

  const runStoreCrawl = async (store, force) => {
    const sid = store.id;
    setError('');
    setSuccess('');
    const payload = {
      storeId: sid,
      skipFreshHours: 0,
    };
    if (force) payload.force = true;
    const result = await adminApi.syncOffers(payload);
    const msg =
      result.detail ||
      result.message ||
      `کراول تکی فروشگاه «${store.nameFa || store.name}» شروع شد.`;
    setSuccess(msg);
    flash(msg, 'pending');
    await refreshJobs();
    ensurePoll();
  };

  const onStopCrawl = async (job) => {
    const jobId = job?.id || job?.jobId || job?.job_id;
    if (!jobId) return;
    setStoppingId(jobId);
    try {
      const result = await adminApi.syncOffers({ cancel: true, jobId });
      const msg = result.detail || 'کراول متوقف شد.';
      setSuccess(msg);
      flash(msg, 'success');
      wasRunningRef.current = false;
      await refreshJobs();
    } catch (err) {
      const msg = err.message || 'توقف کراول ناموفق بود.';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setStoppingId(null);
    }
  };

  const onCrawlStore = async (store) => {
    if (store.storeKind === 'physical') {
      const msg = 'فروشگاه حضوری در صف کراول وب نیست.';
      setError(msg);
      flash(msg, 'error');
      return;
    }
    try {
      const active = await refreshJobs();
      if (active.length) {
        setReplaceDialog({
          next: {
            type: 'store',
            storeId: store.id,
            storeName: store.nameFa || store.name,
          },
          store,
        });
        return;
      }
      await runStoreCrawl(store, false);
    } catch (err) {
      const msg = err.message || 'کراول این فروشگاه ناموفق بود.';
      setError(msg);
      flash(msg, 'error');
    }
  };

  const onCrawlTelegram = async (store) => {
    const channelId =
      store.telegramChannelId ?? store.telegram_channel_id ?? null;
    if (!channelId) {
      setError(
        'برای این فروشگاه کانال تلگرام تعریف نشده. اول ویرایش کنید و یوزرنیم کانال را ذخیره کنید.'
      );
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const result = await adminApi.syncTelegramChannel(channelId);
      setSuccess(
        result.ok === false
          ? `خطا: ${result.error || 'ناموفق'}`
          : `کراول تلگرام «${store.nameFa || store.name}»: ${result.games || 0} بازی`
      );
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onDeleteTelegramChannel = async (store) => {
    const channelId =
      store.telegramChannelId ?? store.telegram_channel_id ?? null;
    if (!channelId) return;
    if (
      !window.confirm(
        `کانال تلگرام این فروشگاه حذف شود؟ (خود فروشگاه حذف نمی‌شود)`
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await adminApi.deleteTelegramChannel(channelId);
      setSuccess('کانال تلگرام حذف شد.');
      flash('کانال تلگرام حذف شد.', 'success');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const crawlStatusLabel = (s) => {
    const st = s.lastCrawlStatus || s.last_crawl_status || '';
    if (st === 'ok') return { text: 'سالم', cls: 'admin-badge success' };
    if (st === 'empty') return { text: 'خالی', cls: 'admin-badge soft' };
    if (st === 'error') return { text: 'خطا', cls: 'admin-badge soft' };
    if (st === 'no_adapter') return { text: 'بدون آداپتر', cls: 'admin-badge soft' };
    return { text: '—', cls: 'muted small' };
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const storeNames = Object.fromEntries(
    items.map((s) => [s.id, s.nameFa || s.name || s.id]),
  );
  const globalJob = globalActiveJob(activeJobs);
  const pageJob =
    globalJob && !items.some((s) => s.id === jobStoreId(globalJob))
      ? globalJob
      : null;

  const onConfirmReplace = async () => {
    if (!replaceDialog?.store) return;
    const store = replaceDialog.store;
    setReplaceDialog(null);
    setReplaceBusy(false);
    try {
      await runStoreCrawl(store, true);
    } catch (err) {
      const msg = err.message || 'کراول این فروشگاه ناموفق بود.';
      setError(msg);
      flash(msg, 'error');
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h3 className="admin-section-title">فروشگاه‌های فعال</h3>
          <p className="muted">
            {count} فروشگاه تحت پوشش — آنلاین، یا حضوری با سایت و آدرس. برای
            فروشگاه فقط‌تلگرامی از منوی «فروشگاه حضوری تلگرام» استفاده کنید.
          </p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-accent" onClick={openCreate}>
            فروشگاه جدید
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <Select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          aria-label="فیلتر نوع فروشگاه"
        >
          <option value="all">همه فروشگاه‌ها</option>
          <option value="online">آنلاین</option>
          <option value="physical">حضوری (سایت + آدرس)</option>
        </Select>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {success && <p className="muted">{success}</p>}
      {pageJob ? (
        <CrawlProgressBar
          job={pageJob}
          label={describeCrawlJob(pageJob, storeNames)}
          onStop={() => onStopCrawl(pageJob)}
          stopping={stoppingId === (pageJob.id || pageJob.jobId)}
        />
      ) : null}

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
                  <th>نوع</th>
                  <th>لایک</th>
                  <th>آدرس / لینک</th>
                  <th>وضعیت</th>
                  <th>کراولر</th>
                  <th>سلامت کراول</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => {
                  const health = crawlStatusLabel(s);
                  const storeJob = jobForStore(activeJobs, s.id);
                  const crawling = Boolean(storeJob);
                  return (
                  <tr key={s.id} className={crawling ? 'is-crawling' : undefined}>
                    <td>
                      <code>{s.id}</code>
                    </td>
                    <td>
                      <strong>{s.nameFa || s.name}</strong>
                      <div className="muted small">{s.name}</div>
                      {storeJob ? (
                        <CrawlProgressBar
                          compact
                          job={storeJob}
                          label={describeCrawlJob(storeJob, storeNames)}
                          onStop={() => onStopCrawl(storeJob)}
                          stopping={stoppingId === (storeJob.id || storeJob.jobId)}
                        />
                      ) : null}
                    </td>
                    <td>
                      {s.storeKind === 'physical' ? (
                        <span className="admin-badge soft">
                          حضوری
                          {(s.telegramChannelUsername ||
                            s.telegram_channel_username) &&
                            ' · تلگرام'}
                        </span>
                      ) : (
                        <span className="admin-badge">آنلاین</span>
                      )}
                      {s.storeKind === 'physical' &&
                      (s.telegramChannelUsername ||
                        s.telegram_channel_username) ? (
                        <div className="muted small" dir="ltr">
                          @
                          {s.telegramChannelUsername ||
                            s.telegram_channel_username}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      {(s.likesCount ?? s.likes_count ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noreferrer" className="admin-ext">
                          لینک
                        </a>
                      ) : (
                        '—'
                      )}
                      {s.address ? (
                        <div className="muted small admin-clip">{s.address}</div>
                      ) : null}
                    </td>
                    <td>
                      {s.isActive ? (
                        <span className="admin-badge success">فعال</span>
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
                    <td>
                      <span className={health.cls}>{health.text}</span>
                      {(s.lastCrawlNote || s.last_crawl_note) ? (
                        <div className="muted small admin-clip">
                          {s.lastCrawlNote || s.last_crawl_note}
                        </div>
                      ) : null}
                    </td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button type="button" className="btn-ghost" onClick={() => openEdit(s)}>
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn-accent"
                          onClick={() => setPartnerStore(s)}
                        >
                          پنل فروشنده
                        </button>
                        {s.storeKind !== 'physical' ? (
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => onCrawlStore(s)}
                          >
                            {crawling ? 'کراول…' : 'کراول'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-ghost"
                              disabled={busy}
                              onClick={() => onCrawlTelegram(s)}
                            >
                              کراول تلگرام
                            </button>
                            {(s.telegramChannelId ||
                              s.telegram_channel_id) && (
                              <button
                                type="button"
                                className="btn-danger"
                                disabled={busy}
                                onClick={() => onDeleteTelegramChannel(s)}
                              >
                                حذف کانال
                              </button>
                            )}
                          </>
                        )}
                        <button type="button" className="btn-danger" onClick={() => onDelete(s.id)}>
                          حذف
                        </button>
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

      {replaceDialog ? (
        <CrawlReplaceDialog
          activeJobs={replaceDialog.active || activeJobs}
          names={storeNames}
          nextLabel={describeNextCrawl(replaceDialog.next)}
          busy={replaceBusy}
          onConfirm={onConfirmReplace}
          onClose={() => {
            if (!replaceBusy) setReplaceDialog(null);
          }}
        />
      ) : null}

      {form && (
        <ModalSheet onClose={busy ? () => {} : closeForm}>
          <form
            className={`admin-modal${busy ? ' is-saving' : ''}`}
            onSubmit={onSave}
            aria-busy={busy ? 'true' : undefined}
          >
            {busy ? (
              <div className="admin-modal-loading" role="status">
                در حال ذخیره…
              </div>
            ) : null}
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش فروشگاه' : 'فروشگاه جدید'}</h3>
              <ModalCloseButton onClick={closeForm} disabled={busy} />
            </div>

            <div className="admin-form-grid">
              {!editingId && (
                <label className="admin-field">
                  <span>شناسه (slug)</span>
                  <input
                    value={form.id}
                    onChange={(e) => setField('id', e.target.value)}
                    required
                    placeholder="مثلاً coremega"
                  />
                </label>
              )}
              <label className="admin-field">
                <span>نام انگلیسی</span>
                <input
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  required
                  placeholder="Coremega"
                />
              </label>
              <label className="admin-field">
                <span>نام فارسی</span>
                <input
                  value={form.nameFa}
                  onChange={(e) => setField('nameFa', e.target.value)}
                  required
                  placeholder="کورمگا"
                />
              </label>
              <div className="admin-field">
                <span>نوع فروشگاه</span>
                <Select
                  value={form.storeKind}
                  onChange={(e) => {
                    const kind = e.target.value;
                    setForm((f) => ({
                      ...f,
                      storeKind: kind,
                      crawlerEnabled: kind === 'online' ? f.crawlerEnabled : false,
                    }));
                  }}
                >
                  <option value="online">آنلاین (سایت + کراولر وب)</option>
                  <option value="physical">حضوری (سایت + آدرس فیزیکی)</option>
                </Select>
              </div>
              {form.storeKind === 'physical' ? (
                <p className="muted small admin-field full">
                  برای فروشگاهی که هم سایت دارد هم آدرس حضوری. اگر فقط کانال
                  تلگرام دارید و می‌خواهید موجودی از t.me کراول شود، از منوی
                  «فروشگاه حضوری تلگرام» ثبت کنید.
                </p>
              ) : null}
              <label className="admin-field full">
                <span>
                  {form.storeKind === 'physical' ? 'آدرس سایت فروشگاه' : 'آدرس سایت'}
                </span>
                <input
                  value={form.url}
                  onChange={(e) => setField('url', e.target.value)}
                  placeholder="https://shop.example.com"
                  dir="ltr"
                  required
                />
                <span className="muted small">
                  با http/https وارد کن؛ اگر فقط دامنه بنویسی خودکار https اضافه می‌شود.
                </span>
              </label>
              {form.storeKind === 'physical' ? (
                <>
                  <label className="admin-field">
                    <span>تلگرام (اختیاری — فقط لینک نمایش)</span>
                    <input
                      value={form.telegramUrl}
                      onChange={(e) => setField('telegramUrl', e.target.value)}
                      placeholder="https://t.me/coremega_game"
                      dir="ltr"
                    />
                  </label>
                  <label className="admin-field">
                    <span>اینستاگرام (اختیاری)</span>
                    <input
                      value={form.instagramUrl}
                      onChange={(e) => setField('instagramUrl', e.target.value)}
                      placeholder="https://instagram.com/coremega"
                      dir="ltr"
                    />
                  </label>
                </>
              ) : null}
              <label className="admin-field">
                <span>مدت تحویل (روز)</span>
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
                <span>
                  {form.storeKind === 'physical'
                    ? 'آدرس حضوری'
                    : 'آدرس حضوری / پستی'}
                </span>
                <textarea
                  rows={2}
                  value={form.address || ''}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder={
                    form.storeKind === 'physical'
                      ? 'آدرس فروشگاه حضوری برای نمایش به مشتری'
                      : 'اختیاری — برای فروشگاه حضوری یا نمایش روی نقشه'
                  }
                  required={form.storeKind === 'physical'}
                />
              </label>
              {editingId ? (
                <p className="muted small admin-field full">
                  لایک‌ها: {(form.likesCount ?? 0).toLocaleString('fa-IR')}
                </p>
              ) : null}
              <ImageUploadField
                label="لوگو فروشگاه"
                value={form.logo}
                onChange={(v) => setField('logo', v)}
                folder="stores"
                placeholder="/stores/….png یا https://…"
                previewClassName="admin-thumb"
              />
              <fieldset className="admin-field full admin-affiliate-box">
                <legend>همکار / ریفرال</legend>
                <label className="admin-field">
                  <span>وضعیت</span>
                  <Select
                    value={form.contractStatus || 'draft'}
                    onChange={(e) => {
                      const status = e.target.value;
                      setForm((f) => ({
                        ...f,
                        contractStatus: status,
                        // یک کنترل کافی است؛ enabled از وضعیت active می‌آید
                        affiliateEnabled: status === 'active',
                      }));
                    }}
                    options={[
                      { value: 'draft', label: 'خاموش' },
                      { value: 'active', label: 'فعال' },
                      { value: 'paused', label: 'متوقف' },
                    ]}
                  />
                </label>
                <label className="admin-field">
                  <span>کد رفرال</span>
                  <input
                    value={form.referralCode}
                    onChange={(e) => setField('referralCode', e.target.value)}
                    placeholder="مثلاً COREMEGA"
                    dir="ltr"
                    disabled={(form.contractStatus || 'draft') !== 'active'}
                  />
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={Boolean(form.showCodeOnSite)}
                    onChange={(e) => setField('showCodeOnSite', e.target.checked)}
                    disabled={(form.contractStatus || 'draft') !== 'active'}
                  />
                  نمایش کد روی سایت به کاربر
                </label>
                {form.showCodeOnSite && (form.contractStatus || 'draft') === 'active' ? (
                  <label className="admin-field">
                    <span>تخفیف کاربر ٪</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={form.userDiscountPercent}
                      onChange={(e) => setField('userDiscountPercent', e.target.value)}
                      placeholder="مثلاً ۵"
                      dir="ltr"
                    />
                  </label>
                ) : null}
                {(form.contractStatus || 'draft') === 'active' ? (
                  <label className="admin-field">
                    <span>کمیسیون کورمگا ٪</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={form.commissionPercent}
                      onChange={(e) => setField('commissionPercent', e.target.value)}
                      placeholder="مثلاً ۸"
                      dir="ltr"
                    />
                  </label>
                ) : null}
                {editingId ? (
                  <div className="admin-field full">
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={agreementBusy || busy}
                      onClick={downloadAffiliateAgreement}
                    >
                      {agreementBusy ? 'در حال آماده‌سازی قرارداد…' : 'دانلود پیش‌نویس قرارداد'}
                    </button>
                  </div>
                ) : null}
                <p className="muted small admin-field full">
                  وقتی وضعیت «فعال» باشد، لینک با پارامتر رفرال و همین کد می‌رود.
                  اگر «نمایش کد» روشن باشد همان کد روی کارت آفر سایت دیده می‌شود.
                  hold تسویه ۱۴ روز.
                </p>
              </fieldset>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                فروشگاه فعال
              </label>
              {form.storeKind === 'physical' ? (
                <MoreInfo className="admin-field full">
                  این نوع برای فروشگاه حضوری با سایت و آدرس است. کراول موجودی از
                  کانال تلگرام را از منوی جداگانه «فروشگاه حضوری تلگرام» مدیریت
                  کنید.
                </MoreInfo>
              ) : (
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={form.crawlerEnabled}
                    onChange={(e) => setField('crawlerEnabled', e.target.checked)}
                  />
                  عضویت در کراولر / کرون (بازی و ظرفیت‌ها)
                </label>
              )}
            </div>

            <div className="admin-modal-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={closeForm}
                disabled={busy}
              >
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy ? 'در حال ذخیره…' : 'ذخیره'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}

      {partnerStore ? (
        <PartnerAccessModal
          storeId={partnerStore.id}
          storeLabel={partnerStore.nameFa || partnerStore.name}
          onClose={() => setPartnerStore(null)}
        />
      ) : null}
    </>
  );
}

function PartnershipsTab({ onActivated }) {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [kindFilter, setKindFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [partnerStoreId, setPartnerStoreId] = useState(null);
  const [partnerLabel, setPartnerLabel] = useState('');

  useEffect(() => {
    setPage(1);
  }, [kindFilter, statusFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page, page_size: ADMIN_PAGE_SIZE };
      if (kindFilter) query.kind = kindFilter;
      if (statusFilter) query.status = statusFilter;
      const data = await adminApi.listPartnerships(query);
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, kindFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (row) => {
    setForm({
      id: row.id,
      kind: row.kind,
      representativeName: row.representativeName || '',
      phone: row.phone || '',
      storeName: row.storeName || '',
      website: row.website || '',
      telegramChannel: row.telegramChannel || row.telegram_channel || '',
      postalAddress: row.postalAddress || '',
      deliveryDays:
        row.deliveryDays != null
          ? String(row.deliveryDays)
          : row.delivery_days != null
            ? String(row.delivery_days)
            : '',
      consoles: Array.isArray(row.consoles) ? row.consoles.join(', ') : '',
      status: row.status || 'pending',
      notes: row.notes || '',
    });
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    if (!form?.id) return;
    setBusy(true);
    setError('');
    try {
      const consoles = String(form.consoles || '')
        .split(/[,\s]+/)
        .map((c) => c.trim())
        .filter(Boolean);
      await adminApi.updatePartnership(form.id, {
        kind: form.kind,
        representativeName: form.representativeName.trim(),
        phone: form.phone.trim(),
        storeName: form.storeName.trim(),
        website: form.website.trim(),
        telegramChannel: (form.telegramChannel || '').trim(),
        postalAddress: form.postalAddress.trim(),
        deliveryDays: form.deliveryDays
          ? Number(form.deliveryDays)
          : null,
        consoles,
        status: form.status,
        notes: form.notes.trim(),
      });
      setMsg('درخواست به‌روز شد.');
      closeForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onActivate = async (row, { kind } = {}) => {
    const kindLabel = (kind || row.kind) === 'physical' ? 'حضوری' : 'آنلاین';
    if (
      !window.confirm(
        `فروشگاه «${row.storeName}» به‌صورت ${kindLabel} فعال و در فروشگاه‌های فعال ثبت شود؟`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setError('');
    setMsg('');
    try {
      const payload = kind ? { kind } : {};
      const data = await adminApi.activatePartnership(row.id, payload);
      const text =
        data.message ||
        data.detail ||
        `فروشگاه «${row.storeName}» با موفقیت فعال شد.`;
      setMsg(text);
      await load();
      onActivated?.();
    } catch (err) {
      setError(err.message || 'فعال‌سازی ناموفق بود.');
    } finally {
      setBusyId(null);
    }
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h3 className="admin-section-title">درخواست همکاری</h3>
          <p className="muted">{count} درخواست</p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
            تازه‌سازی
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
          <option value="">همه انواع</option>
          <option value="online">آنلاین</option>
          <option value="physical">حضوری</option>
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          <option value="pending">در انتظار</option>
          <option value="contacted">تماس گرفته‌شده</option>
          <option value="activated">فعال‌شده</option>
          <option value="rejected">رد شده</option>
        </Select>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {msg && <div className="admin-alert admin-alert-ok">{msg}</div>}

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>نوع</th>
                  <th>فروشگاه / نماینده</th>
                  <th>تماس</th>
                  <th>سایت / تلگرام / آدرس</th>
                  <th>کنسول‌ها</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="shop"
                        title="درخواست همکاری نیست"
                        description="درخواست همکاری‌ای ثبت نشده است."
                      />
                    </td>
                  </tr>
                )}
                {items.map((r) => {
                  const storeId = r.createdStoreId || r.created_store_id;
                  const isActivated = r.status === 'activated' || Boolean(storeId);
                  return (
                  <tr key={r.id}>
                    <td>
                      {r.kind === 'physical' ? (
                        <span className="admin-badge soft">حضوری</span>
                      ) : (
                        <span className="admin-badge">آنلاین</span>
                      )}
                    </td>
                    <td>
                      <strong>{r.storeName}</strong>
                      <div className="muted small">{r.representativeName}</div>
                      {storeId ? (
                        <div className="muted small" dir="ltr">
                          store: {storeId}
                        </div>
                      ) : null}
                    </td>
                    <td dir="ltr">{r.phone}</td>
                    <td>
                      {r.website ? (
                        <a href={r.website} target="_blank" rel="noreferrer" className="admin-ext">
                          سایت
                        </a>
                      ) : (
                        '—'
                      )}
                      {(r.telegramChannel || r.telegram_channel) ? (
                        <div className="muted small" dir="ltr">
                          @{r.telegramChannel || r.telegram_channel}
                        </div>
                      ) : null}
                      {r.postalAddress ? (
                        <div className="muted small admin-clip">{r.postalAddress}</div>
                      ) : null}
                      {(r.deliveryDays || r.delivery_days) ? (
                        <div className="muted small">
                          تحویل {r.deliveryDays || r.delivery_days} روزه
                        </div>
                      ) : null}
                    </td>
                    <td className="small">
                      {(r.consoles || [])
                        .map((c) => CONSOLE_LABELS[c] || c)
                        .join(' · ') || '—'}
                    </td>
                    <td>
                      {isActivated ? (
                        <span className="admin-badge success">فعال‌شده</span>
                      ) : (
                        <span className="admin-badge soft">
                          {STATUS_LABELS[r.status] || r.status || 'فعال‌نشده'}
                        </span>
                      )}
                    </td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button type="button" className="btn-ghost" onClick={() => openEdit(r)}>
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={!storeId}
                          title={
                            storeId
                              ? 'ایجاد یوزر/پسورد و لینک پنل'
                              : 'اول فروشگاه را فعال کنید'
                          }
                          onClick={() => {
                            if (!storeId) return;
                            setPartnerStoreId(storeId);
                            setPartnerLabel(r.storeName || storeId);
                          }}
                        >
                          ارسال پنل
                        </button>
                        <button
                          type="button"
                          className="btn-accent"
                          disabled={busyId === r.id}
                          onClick={() => onActivate(r)}
                        >
                          {busyId === r.id
                            ? '...'
                            : isActivated
                              ? 'به‌روزرسانی فعال‌سازی'
                              : 'فعال کردن فروشگاه'}
                        </button>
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

      {form && (
        <ModalSheet onClose={closeForm}>
          <form className="admin-modal" onSubmit={onSave}>
            <div className="admin-modal-head">
              <h3>ویرایش درخواست #{form.id}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>
            <div className="admin-form-grid">
              <div className="admin-field">
                <span>نوع</span>
                <Select value={form.kind} onChange={(e) => setField('kind', e.target.value)}>
                  <option value="online">آنلاین</option>
                  <option value="physical">حضوری</option>
                </Select>
              </div>
              <div className="admin-field">
                <span>وضعیت</span>
                <Select value={form.status} onChange={(e) => setField('status', e.target.value)}>
                  <option value="pending">در انتظار</option>
                  <option value="contacted">تماس گرفته‌شده</option>
                  <option value="activated">فعال‌شده</option>
                  <option value="rejected">رد شده</option>
                </Select>
              </div>
              <label className="admin-field">
                <span>نام نماینده</span>
                <input
                  value={form.representativeName}
                  onChange={(e) => setField('representativeName', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>تلفن</span>
                <input
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  required
                  dir="ltr"
                />
              </label>
              <label className="admin-field full">
                <span>نام فروشگاه</span>
                <input
                  value={form.storeName}
                  onChange={(e) => setField('storeName', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field full">
                <span>سایت</span>
                <input
                  value={form.website}
                  onChange={(e) => setField('website', e.target.value)}
                  placeholder="https://coremega.ir"
                  dir="ltr"
                />
              </label>
              <label className="admin-field full">
                <span>آیدی کانال تلگرام</span>
                <input
                  value={form.telegramChannel || ''}
                  onChange={(e) => setField('telegramChannel', e.target.value)}
                  placeholder="@coremega_game"
                  dir="ltr"
                />
              </label>
              <label className="admin-field full">
                <span>آدرس پستی</span>
                <textarea
                  rows={2}
                  value={form.postalAddress}
                  onChange={(e) => setField('postalAddress', e.target.value)}
                  placeholder="تهران، دفتر Coremega"
                />
              </label>
              <label className="admin-field">
                <span>مدت تحویل (روز)</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={form.deliveryDays || ''}
                  onChange={(e) => setField('deliveryDays', e.target.value)}
                  placeholder="مثلاً ۲"
                />
              </label>
              <label className="admin-field full">
                <span>کنسول‌ها (با کاما)</span>
                <input
                  value={form.consoles}
                  onChange={(e) => setField('consoles', e.target.value)}
                  placeholder="ps4, ps5, xbox_series_x, nintendo_switch"
                  dir="ltr"
                />
              </label>
              <label className="admin-field full">
                <span>یادداشت ادمین</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                />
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

      {partnerStoreId ? (
        <PartnerAccessModal
          storeId={partnerStoreId}
          storeLabel={partnerLabel}
          onClose={() => setPartnerStoreId(null)}
        />
      ) : null}
    </>
  );
}

export default function AdminStores() {
  const [tab, setTab] = useState('requests');
  const [activeKey, setActiveKey] = useState(0);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>فروشگاه‌ها</h2>
          <MoreInfo>
            از این صفحه درخواست همکاری، دسترسی پنل فروشنده و اکسل کاتالوگ را مدیریت کنید.
          </MoreInfo>
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="بخش‌های فروشگاه‌ها"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'requests', label: 'درخواست همکاری' },
          { id: 'active', label: 'فروشگاه‌های فعال' },
          { id: 'imports', label: 'اکسل فروشنده‌ها' },
        ]}
      />

      {tab === 'requests' ? (
        <PartnershipsTab
          onActivated={() => {
            setActiveKey((k) => k + 1);
          }}
        />
      ) : tab === 'imports' ? (
        <PartnerImportsTab />
      ) : (
        <ActiveStoresTab key={activeKey} />
      )}
    </div>
  );
}
