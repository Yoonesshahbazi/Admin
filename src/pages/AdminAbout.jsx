import { useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

export default function AdminAbout() {
  const [title, setTitle] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const page = await adminApi.getPage('about');
        if (!alive) return;
        setTitle(page.title || '');
        setBodyHtml(page.bodyHtml || page.body_html || '');
        setUpdatedAt(page.updatedAt || page.updated_at || '');
      } catch (e) {
        if (alive) setError(e.message || 'خطا در دریافت صفحه درباره ما');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setOk('');
    try {
      const page = await adminApi.updatePage('about', {
        title: title.trim(),
        bodyHtml,
      });
      setTitle(page.title || title);
      setBodyHtml(page.bodyHtml || page.body_html || bodyHtml);
      setUpdatedAt(page.updatedAt || page.updated_at || '');
      setOk('صفحه درباره ما ذخیره شد.');
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>درباره ما / شفافیت</h2>
          <p className="muted">متن عمومی صفحه درباره ما را از اینجا ویرایش کنید</p>
        </div>
        {updatedAt && (
          <p className="muted" style={{ margin: 0 }}>
            آخرین به‌روزرسانی:{' '}
            {new Date(updatedAt).toLocaleString('fa-IR')}
          </p>
        )}
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {ok && <div className="admin-alert admin-alert-ok">{ok}</div>}
      {loading && <p className="muted">در حال بارگذاری...</p>}

      {!loading && (
        <form className="admin-form" onSubmit={onSave}>
          <label className="admin-field">
            <span>عنوان صفحه</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
            />
          </label>

          <label className="admin-field">
            <span>محتوا (HTML)</span>
            <textarea
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              rows={22}
              dir="rtl"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.85rem' }}
              required
            />
          </label>

          <p className="muted" style={{ marginTop: '-0.5rem' }}>
            می‌توانید از تگ‌های مثل <code>&lt;p&gt;</code>، <code>&lt;h2&gt;</code>،{' '}
            <code>&lt;ul&gt;</code> و <code>&lt;a href="..."&gt;</code> استفاده کنید. برای لینک
            تلگرام از آدرس کانال استفاده کنید.
          </p>

          <div className="admin-form-actions">
            <button type="submit" className="btn-accent" disabled={saving}>
              {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
            </button>
            <a
              className="btn-ghost"
              href="https://coremega-front.vercel.app/about"
              target="_blank"
              rel="noreferrer"
            >
              مشاهده در سایت
            </a>
          </div>
        </form>
      )}
    </div>
  );
}
