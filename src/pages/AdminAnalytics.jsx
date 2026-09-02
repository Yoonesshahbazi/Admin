import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import Select from '../components/Select';
import SegmentedTabs from '../components/SegmentedTabs';

function formatWhen(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('fa-IR');
  } catch {
    return value;
  }
}

function sourceLabel(source) {
  if (source === 'google_organic') return 'گوگل ارگانیک';
  if (source === 'google_paid') return 'گوگل پولی';
  if (source === 'direct') return 'مستقیم';
  if (source === 'referral') return 'ارجاع';
  return source || '—';
}

function deviceLabel(device) {
  if (device === 'mobile') return 'موبایل';
  if (device === 'tablet') return 'تبلت';
  if (device === 'desktop') return 'دسکتاپ';
  return device || '—';
}

export default function AdminAnalytics() {
  const { flash } = useAdminAuth();
  const [days, setDays] = useState(30);
  const [segment, setSegment] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [excluding, setExcluding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.analyticsSummary({
        days,
        googleOnly: segment === 'google',
      });
      setData(res);
    } catch (e) {
      setError(e.message || 'خطا در دریافت بازدید');
    } finally {
      setLoading(false);
    }
  }, [days, segment]);

  useEffect(() => {
    load();
  }, [load]);

  const excludeMine = async () => {
    setExcluding(true);
    try {
      const res = await adminApi.analyticsExcludeIp();
      flash(res.message || 'IP شما از آمار حذف شد.', 'success');
      await load();
    } catch (e) {
      flash(e.message || 'حذف IP ناموفق بود.', 'error');
    } finally {
      setExcluding(false);
    }
  };

  const totals = data?.totals || {};
  const byCity = data?.byCity || data?.by_city || [];
  const byDevice = data?.byDevice || data?.by_device || [];
  const byPage = data?.byPage || data?.by_page || [];
  const recent = data?.recent || [];
  const excluded = data?.excludedIps || data?.excluded_ips || [];

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بازدید سایت</h2>
          <MoreInfo>
            بازدید واقعی صفحات سایت (نه کلیک سرچ کنسول). IP خودت را حذف کن تا بفهمی
            بقیه از گوگل آمده‌اند یا نه. شهر از هدر CDN می‌آید.
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <label className="admin-field" style={{ minWidth: 140, margin: 0 }}>
            <span>بازه</span>
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>۷ روز</option>
              <option value={30}>۳۰ روز</option>
              <option value={90}>۹۰ روز</option>
            </Select>
          </label>
          <button
            type="button"
            className="btn-ghost"
            onClick={excludeMine}
            disabled={excluding}
          >
            {excluding ? 'در حال حذف…' : 'IP من را از آمار حذف کن'}
          </button>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}
      {loading ? <p className="muted">در حال بارگذاری...</p> : null}

      {!loading && data ? (
        <>
          <SegmentedTabs
            ariaLabel="منبع بازدید"
            value={segment}
            onChange={setSegment}
            items={[
              { id: 'all', label: 'همه', count: totals.visits ?? 0 },
              {
                id: 'google',
                label: 'گوگل ارگانیک',
                count: totals.googleOrganic ?? 0,
              },
            ]}
          />

          <section className="admin-click-panel">
            <p className="muted">
              بازدیدکننده یکتا: {totals.visitors ?? 0} · کاربر جدید:{' '}
              {totals.newVisitors ?? 0} · گوگل ارگانیک: {totals.googleOrganic ?? 0}
            </p>

            <h3 className="admin-panel-sub">شهر</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>شهر</th>
                    <th>کشور</th>
                    <th>بازدید</th>
                  </tr>
                </thead>
                <tbody>
                  {byCity.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="admin-empty-cell">
                        <EmptyState
                          variant="table"
                          icon="cursor"
                          title="شهری ثبت نشده"
                          description="وقتی بازدید از طریق سایت بیاید، شهر از CDN پر می‌شود."
                        />
                      </td>
                    </tr>
                  ) : (
                    byCity.map((row) => (
                      <tr key={`${row.city}-${row.country}`}>
                        <td>{row.city || '—'}</td>
                        <td>{row.country || '—'}</td>
                        <td>{row.visits}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <h3 className="admin-panel-sub">دستگاه</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>دستگاه</th>
                    <th>بازدید</th>
                  </tr>
                </thead>
                <tbody>
                  {byDevice.map((row) => (
                    <tr key={row.device}>
                      <td>{deviceLabel(row.device)}</td>
                      <td>{row.visits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="admin-panel-sub">صفحات</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>مسیر</th>
                    <th>بازدید</th>
                  </tr>
                </thead>
                <tbody>
                  {byPage.map((row) => (
                    <tr key={row.path}>
                      <td>
                        <code>{row.path}</code>
                      </td>
                      <td>{row.visits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="admin-panel-sub">آخرین بازدیدها</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>زمان</th>
                    <th>صفحه</th>
                    <th>منبع</th>
                    <th>دستگاه</th>
                    <th>شهر</th>
                    <th>جدید؟</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="admin-empty-cell">
                        <EmptyState
                          variant="table"
                          icon="cursor"
                          title="بازدیدی در این بازه نیست"
                          description="بعد از دیپلوی، ورودهای گوگل اینجا می‌آیند — به‌جز IP حذف‌شده."
                        />
                      </td>
                    </tr>
                  ) : (
                    recent.map((row, i) => (
                      <tr key={`${row.createdAt || row.created_at}-${i}`}>
                        <td>{formatWhen(row.createdAt || row.created_at)}</td>
                        <td>
                          <code>{row.path}</code>
                        </td>
                        <td>{sourceLabel(row.source)}</td>
                        <td>{deviceLabel(row.device)}</td>
                        <td>{row.city || '—'}</td>
                        <td>
                          {row.isNewVisitor || row.is_new_visitor ? 'بله' : 'خیر'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {excluded.length > 0 ? (
              <p className="muted">
                IPهای حذف‌شده: {excluded.map((row) => row.ip).join('، ')}
              </p>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
