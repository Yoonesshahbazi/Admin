import { useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { mediaUrl } from '../utils/media';

const AUDIO_ACCEPT =
  'audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/opus,audio/wav,audio/webm,.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.webm';

export default function AudioUploadField({
  label,
  value,
  onChange,
  folder = 'voice',
  placeholder = '/media/voice/…',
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
      const next = res.path || res.url || '';
      if (!next) throw new Error('آپلود بدون آدرس برگشت');
      onChange(next);
      if (typeof onUploaded === 'function') onUploaded(next);
    } catch (err) {
      const msg = err.message || 'آپلود وویس ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-field full">
      <span>{label}</span>
      <div className="admin-image-upload">
        <div className="admin-image-upload-actions">
          <button
            type="button"
            className="btn-accent"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'در حال آپلود…' : 'انتخاب وویس از لپ‌تاپ'}
          </button>
          {value ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={uploading}
              onClick={() => onChange('')}
            >
              حذف وویس
            </button>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept={AUDIO_ACCEPT}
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
          <audio
            className="admin-voice-preview"
            controls
            preload="metadata"
            src={mediaUrl(value)}
          >
            مرورگر پخش صدا را پشتیبانی نمی‌کند.
          </audio>
        ) : null}
      </div>
    </div>
  );
}
