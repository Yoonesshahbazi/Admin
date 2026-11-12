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

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function faNum(value, digits = 0) {
  if (value == null || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n
    .toFixed(digits)
    .replace(/\d/g, (digit) => FA_DIGITS[digit]);
}

function faDay(iso) {
  if (!iso) return '';
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('fa-IR', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function EngagementChart({ series }) {
  const width = 640;
  const height = 168;
  const pad = { l: 8, r: 8, t: 14, b: 10 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const max = Math.max(
    1,
    ...series.map((point) => Math.max(point.dau || 0, point.wau || 0, point.mau || 0)),
  );
  const x = (index) =>
    pad.l + (series.length <= 1 ? innerW / 2 : (index / (series.length - 1)) * innerW);
  const y = (value) => pad.t + innerH - (value / max) * innerH;
  const path = (key) =>
    series
      .map((point, index) => {
        const cmd = index === 0 ? 'M' : 'L';
        return `${cmd}${x(index).toFixed(1)} ${y(Number(point[key]) || 0).toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="admin-engagement-plot">
      <svg
        className="admin-engagement-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="روند کاربر فعال ۳۰ روز"
      >
        <line className="line-base" x1={pad.l} y1={y(0)} x2={width - pad.r} y2={y(0)} />
        <path className="line-mau" d={path('mau')} />
        <path className="line-wau" d={path('wau')} />
        <path className="line-dau" d={path('dau')} />
      </svg>
      <div className="admin-engagement-axis">
        <span>{faDay(series[0]?.date)}</span>
        <span>{faDay(series[series.length - 1]?.date)}</span>
      </div>
    </div>
  );
}

function EngagementPanel({ engagement }) {
  const series = Array.isArray(engagement?.series) ? engagement.series : [];
  const hasActivity = series.some((point) => point.dau || point.wau || point.mau);
  const cards = [
    {
      key: 'dau',
      label: 'امروز',
      hint: 'یک نفر در روز یک‌بار حساب می‌شود',
      digits: 0,
    },
    {
      key: 'wau',
      label: '۷ روز',
      hint: 'یک نفر در این هفته',
      digits: 0,
    },
    {
      key: 'mau',
      label: '۳۰ روز',
      hint: 'یک نفر در این ماه',
      digits: 0,
    },
    {
      key: 'averageActivity',
      label: 'میانگین فعالیت',
      hint: 'کلیک ورود برای هر کاربر فعال در ۳۰ روز',
      digits: 1,
    },
  ];

  return (
    <section className="admin-click-panel admin-engagement" role="region" aria-label="کاربر فعال">
      <div>
        <h3>کاربر فعال — ورود واقعی به فروشگاه</h3>
        <p className="muted admin-panel-lead">
          فقط کلیک ورود به فروشگاه؛ بازدید صفحه داخل این عدد نیست.
        </p>
      </div>
      <div className="admin-stats">
        {cards.map((card) => {
          const raw = engagement?.[card.key];
          const value = card.key === 'averageActivity' ? raw : raw ?? 0;
          return (
            <div key={card.key} className="admin-stat-card">
              <span className="admin-stat-value">{faNum(value, card.digits)}</span>
              <span className="admin-stat-label">{card.label}</span>
              <span className="admin-stat-hint">{card.hint}</span>
            </div>
          );
        })}
      </div>
      {hasActivity ? (
        <>
          <EngagementChart series={series} />
          <ul className="admin-engagement-legend">
            <li>
              <i className="dau" /> امروز
            </li>
            <li>
              <i className="wau" /> ۷ روز
            </li>
            <li>
              <i className="mau" /> ۳۰ روز
            </li>
          </ul>
          <p className="muted admin-panel-lead">
            خط پر همان روز است، خط روشن ۷ روز، خط نقطه‌چین ۳۰ روز. عدد بزرگ‌تر جمع روزها نیست.
          </p>
        </>
      ) : (
        <p className="muted admin-panel-lead">
          از اولین ورود به فروشگاه بعد از این تغییر، نمودار پر می‌شود. کلیک‌های قبلی شناسه
          مرورگر ندارند.
        </p>
      )}
    </section>
  );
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
          <EngagementPanel engagement={data.engagement} />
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
