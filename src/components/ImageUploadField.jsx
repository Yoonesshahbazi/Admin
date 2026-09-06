import { useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { mediaUrl } from '../utils/media';

/**
 * Instant image upload from laptop + optional manual URL/path.
 * onChange(url) receives absolute media URL (or cleared '').
 */
export default function ImageUploadField({
  label,
  value,
  onChange,
  folder = 'covers',
  placeholder = 'یا مسیر/URL را اینجا بنویس…',
  previewClassName = 'admin-thumb',
  wide = false,
  onUploaded,
}) {
  const { flash } = useAdminAuth();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await adminApi.uploadMedia(file, folder);
      // Prefer relative /media/... so DB stays host-independent after redeploys.
      const next = res.path || res.url || '';
      if (!next) throw new Error('آپلود بدون آدرس برگشت');
      onChange(next);
      if (typeof onUploaded === 'function') onUploaded(next);
    } catch (err) {
      const msg = err.message || 'آپلود ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`admin-field ${wide ? 'full' : ''}`}>
      <span>{label}</span>
      <div className="admin-image-upload">
        <div className="admin-image-upload-actions">
          <button
            type="button"
            className="btn-accent"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'در حال آپلود…' : 'انتخاب از لپ‌تاپ'}
          </button>
          {value ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={uploading}
              onClick={() => onChange('')}
            >
              حذف تصویر
            </button>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
            hidden
            onChange={onPick}
          />
        </div>
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          dir="ltr"
        />
        {error ? <p className="admin-upload-error">{error}</p> : null}
        {value ? (
          <img
            src={mediaUrl(value)}
            alt=""
            className={`${previewClassName}${wide ? ' preview' : ''}`}
            style={{ marginTop: 8 }}
            onError={(e) => {
              e.currentTarget.style.opacity = '0.35';
            }}
          />
        ) : (
          <p className="muted small" style={{ margin: '0.35rem 0 0' }}>
            JPG / PNG / WEBP — حداکثر ۵ مگابایت · پس از آپلود به WebP بهینه می‌شود
          </p>
        )}
      </div>
    </div>
  );
}
