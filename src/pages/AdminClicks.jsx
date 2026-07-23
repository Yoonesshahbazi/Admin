import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

export default function AdminClicks() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.clicksSummary({ days });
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

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>کلیک‌های خروجی</h2>
          <p className="muted">ردیابی رفتن کاربران به فروشگاه‌ها</p>
        </div>
        <label className="admin-field" style={{ minWidth: 140 }}>
          <span>بازه</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>۷ روز</option>
            <option value={14}>۱۴ روز</option>
            <option value={30}>۳۰ روز</option>
          </select>
        </label>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {loading && <p className="muted">در حال بارگذاری...</p>}

      {!loading && data && (
        <>
          <div className="admin-stats" style={{ marginBottom: '1.25rem' }}>
            <div className="admin-stat-card">
              <span className="admin-stat-value">{data.total ?? 0}</span>
              <span className="admin-stat-label">کل کلیک ({data.days} روز)</span>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>فروشگاه</th>
                  <th>شناسه</th>
                  <th>کلیک</th>
                </tr>
              </thead>
              <tbody>
                {(data.byStore || data.by_store || []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="muted">
                      هنوز کلیکی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  (data.byStore || data.by_store || []).map((row) => (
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
        </>
      )}
    </div>
  );
}
