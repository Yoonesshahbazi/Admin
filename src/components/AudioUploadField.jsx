import { useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { mediaUrl } from '../utils/media';
import { splitVoiceUrls, voiceTrackTitle } from '../pages/voiceBlogForm';

const AUDIO_ACCEPT =
  'audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/opus,audio/wav,audio/webm,.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.webm,.zip,application/zip';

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
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState('');
  const [error, setError] = useState('');

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setPhase('sending');
    setError('');
    flash('آپلود وویس شروع شد.', 'pending');
    try {
      const res = await adminApi.uploadVoice(file, folder, {
        onProgress: (pct) => {
          setProgress(pct);
          if (pct >= 96) setPhase('saving');
        },
      });
      const paths = Array.isArray(res.paths) ? res.paths.filter(Boolean) : [];
      const next = paths.length ? paths.join('\n') : res.path || res.url || '';
      if (!next) throw new Error('آپلود بدون آدرس برگشت');
      setProgress(100);
      setPhase('done');
      onChange(next);
      if (typeof onUploaded === 'function') onUploaded(next);
    } catch (err) {
      const msg = err.message || 'آپلود وویس ناموفق بود';
      setError(msg);
      setPhase('');
      flash(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const labelText =
    phase === 'saving'
      ? 'فایل رسید؛ در حال ذخیره…'
      : uploading
        ? `در حال آپلود ${progress}٪`
        : 'انتخاب وویس یا ZIP از لپ‌تاپ';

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
            {labelText}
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
        {uploading || phase === 'done' ? (
          <div className="admin-upload-progress">
            <div
              className="admin-upload-progress__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label="پیشرفت آپلود وویس"
            >
              <span style={{ width: `${Math.max(progress, phase === 'saving' ? 100 : 0)}%` }} />
            </div>
            <p className="muted small">
              {phase === 'saving'
                ? 'آپلود تمام شد؛ سرور فایل را ذخیره می‌کند.'
                : phase === 'done'
                  ? 'آپلود تمام شد.'
                  : `${progress}٪ ارسال شد`}
            </p>
          </div>
        ) : null}
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          dir="ltr"
        />
        {error ? <p className="admin-upload-error">{error}</p> : null}
        {splitVoiceUrls(value).map((src) => (
          <div className="admin-voice-track" key={src}>
            <p className="admin-voice-track-name">{voiceTrackTitle(src)}</p>
            <audio
              className="admin-voice-preview"
              controls
              preload="metadata"
              src={mediaUrl(src)}
            >
              مرورگر پخش صدا را پشتیبانی نمی‌کند.
            </audio>
          </div>
        ))}
      </div>
    </div>
  );
}
