import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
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
  if (source === 'sponsor_home') return 'بنر اسپانسر';
  return 'مستقیم';
}

function statusLabel(status, conversionEvent) {
  if (status === 'converted') {
    const ev =
      conversionEvent === 'download'
        ? 'دانلود'
        : conversionEvent === 'purchase'
          ? 'خرید'
          : 'تبدیل';
    return ev;
  }
  if (status === 'landed') return 'ورود';
  return status || '—';
}

function StoreClicksTable({ rows, emptyText }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>فروشگاه</th>
            <th>شناسه</th>
            <th>کلیک (ورود)</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={3} className="admin-empty-cell">
                <EmptyState
                  variant="table"
                  icon="cursor"
                  title={emptyText}
                  description="هنوز ورودی ثبت نشده است."
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.storeId || row.store_id}>
                <td>
                  <strong>{row.storeName || row.store_name}</strong>
                </td>
                <td>
                  <code>{row.storeId || row.store_id}</code>
                </td>
                <td>{row.clicks}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function RecentClicksTable({ rows, emptyText, showSource = true }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>نام کاربری</th>
            <th>شماره تلفن</th>
            <th>فروشگاه</th>
            {showSource && <th>منبع</th>}
            <th>وضعیت</th>
            <th>بازی</th>
            <th>زمان</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={showSource ? 7 : 6} className="admin-empty-cell">
                <EmptyState
                  variant="table"
                  icon="cursor"
                  title={emptyText}
                  description="موردی در این بازه نیست."
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const isGuest = row.isGuest ?? row.is_guest;
              const status = row.status;
              const conversionEvent =
                row.conversionEvent || row.conversion_event || '';
              return (
                <tr key={row.id}>
                  <td>
                    {isGuest ? (
                      <span className="muted">مهمان</span>
                    ) : (
                      <strong>{row.username || '—'}</strong>
                    )}
                  </td>
                  <td dir="ltr">{isGuest ? '—' : row.phone || '—'}</td>
                  <td>
                    {row.storeName || row.store_name || row.storeId || row.store_id}
                  </td>
                  {showSource && (
                    <td>
                      <span
                        className={
                          row.source === 'sponsor_home' ? 'admin-badge soft' : 'muted'
                        }
                      >
                        {sourceLabel(row.source)}
                      </span>
                    </td>
                  )}
                  <td>
                    <span
                      className={
                        status === 'converted' ? 'admin-badge soft' : 'muted'
                      }
                    >
                      {statusLabel(status, conversionEvent)}
                    </span>
                  </td>
                  <td className="muted">{row.gameTitle || row.game_title || '—'}</td>
                  <td>
                    {formatWhen(
                      row.landedAt ||
                        row.landed_at ||
                        row.createdAt ||
                        row.created_at
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminClicks() {
  const [days, setDays] = useState(7);
  const [segment, setSegment] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.clicksSummary({ days, limit: 50 });
      setData(res);
    } catch (e) {
      setError(e.message || 'خطا در دریافت کلیک‌ها');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const byStore = data?.byStore || data?.by_store || [];
  const recent = data?.recent || [];
  const recentAttributed =
    data?.recentAttributed || data?.recent_attributed || [];
  const sponsorHome = data?.sponsorHome || data?.sponsor_home || {};
  const sponsorByStore = sponsorHome.byStore || sponsorHome.by_store || [];
  const sponsorRecent = sponsorHome.recent || [];
  const sponsorTotal = sponsorHome.total ?? 0;

  const chips = useMemo(
    () => [
      {
        id: 'all',
        label: 'ورود به فروشگاه',
        count: data?.total ?? 0,
      },
      {
        id: 'attributed',
        label: 'با هویت کاربر',
        count: data?.attributed ?? 0,
      },
      {
        id: 'converted',
        label: 'تبدیل شریک',
        count: data?.converted ?? 0,
      },
      {
        id: 'sponsor',
        label: 'کلیک اسپانسر',
        count: sponsorTotal,
      },
    ],
    [data?.total, data?.attributed, data?.converted, sponsorTotal]
  );

  const convertedRows = useMemo(
    () =>
      (recent || []).filter(
        (r) => (r.status || '') === 'converted'
      ),
    [recent]
  );

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>کلیک‌های خروجی</h2>
          <MoreInfo>
            فقط ورود واقعی به فروشگاه (ریدایرکت /go) شمرده می‌شود. تبدیل‌ها از پست‌بک شریک
            می‌آیند.
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <label className="admin-field" style={{ minWidth: 140, margin: 0 }}>
            <span>بازه</span>
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>۷ روز</option>
              <option value={14}>۱۴ روز</option>
              <option value={30}>۳۰ روز</option>
            </Select>
          </label>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {loading && <p className="muted">در حال بارگذاری...</p>}

      {!loading && data && (
        <>
          <SegmentedTabs
            ariaLabel="دسته‌بندی کلیک‌ها"
            value={segment}
            onChange={setSegment}
            items={chips}
          />

          {segment === 'all' && (
            <section className="admin-click-panel" role="tabpanel">
              <MoreInfo>
                ورودهای تأییدشده به فروشگاه در {data.days} روز اخیر (بدون intentهای ناقص).
              </MoreInfo>
              <StoreClicksTable
                rows={byStore}
                emptyText="هنوز ورودی ثبت نشده است."
              />
              <h3 className="admin-panel-sub">آخرین ورودها</h3>
              <RecentClicksTable
                rows={recent}
                emptyText="ورودی در این بازه نیست."
              />
            </section>
          )}

          {segment === 'attributed' && (
            <section className="admin-click-panel" role="tabpanel">
              <MoreInfo>
                فقط ورودهایی که با نام کاربری / شماره تلفن ثبت شده‌اند.
              </MoreInfo>
              <div className="admin-stats" style={{ marginBottom: '1rem' }}>
                <div className="admin-stat-card">
                  <span className="admin-stat-value">{data.attributed ?? 0}</span>
                  <span className="admin-stat-label">ورود با هویت</span>
                </div>
              </div>
              <RecentClicksTable
                rows={recentAttributed}
                emptyText="هنوز ورود با هویت کاربر ثبت نشده."
              />
            </section>
          )}

          {segment === 'converted' && (
            <section className="admin-click-panel" role="tabpanel">
              <MoreInfo>
                تبدیل‌های اعلامی شریک (خرید / دانلود) از طریق پست‌بک.
              </MoreInfo>
              <div className="admin-stats" style={{ marginBottom: '1rem' }}>
                <div className="admin-stat-card">
                  <span className="admin-stat-value">{data.converted ?? 0}</span>
                  <span className="admin-stat-label">تبدیل شریک</span>
                </div>
              </div>
              <RecentClicksTable
                rows={convertedRows}
                emptyText="هنوز تبدیلی از شریک نیامده."
              />
            </section>
          )}

          {segment === 'sponsor' && (
            <section className="admin-click-panel" role="tabpanel">
              <MoreInfo>
                فقط ورود از بنر اسپانسر صفحهٔ اول — جدا از CTA مستقیم محصول.
              </MoreInfo>
              <div className="admin-stats" style={{ marginBottom: '1rem' }}>
                <div className="admin-stat-card">
                  <span className="admin-stat-value">{sponsorTotal}</span>
                  <span className="admin-stat-label">ورود از بنر اسپانسر</span>
                </div>
              </div>
              <h3 className="admin-panel-sub">به‌ازای فروشگاه</h3>
              <StoreClicksTable
                rows={sponsorByStore}
                emptyText="هنوز ورودی از بنر اسپانسر ثبت نشده است."
              />
              <h3 className="admin-panel-sub">آخرین ورودهای بنر</h3>
              <RecentClicksTable
                rows={sponsorRecent}
                emptyText="ورود بنر اسپانسری در این بازه نیست."
                showSource={false}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
