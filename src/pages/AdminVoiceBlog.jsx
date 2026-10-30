import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import MoreInfo from '../components/MoreInfo';
import ImageUploadField from '../components/ImageUploadField';
import AudioUploadField from '../components/AudioUploadField';
import {
  EMPTY_VOICE_DRAFT,
  splitVoiceUrls,
  voiceCoverRequired,
  voicePostToDraft,
  voicePublishPayload,
  voiceRequired,
  voiceSavePayload,
} from './voiceBlogForm';

const VOICE_LIST_SIZE = 80;

export default function AdminVoiceBlog() {
  const { flash } = useAdminAuth();
  const [posts, setPosts] = useState([]);
  const [postCount, setPostCount] = useState(0);
  const [query, setQuery] = useState('');
  const [listPage, setListPage] = useState(1);
  const [draft, setDraft] = useState({ ...EMPTY_VOICE_DRAFT });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadPosts = useCallback(
    async (q = query, pageNum = listPage) => {
      try {
        const data = await adminApi.listBlogPosts({
          page: pageNum,
          page_size: VOICE_LIST_SIZE,
          q: q.trim() || undefined,
          has_voice: 1,
        });
        const { results, count } = unwrapList(data);
        setPosts(results || []);
        setPostCount(count);
      } catch (err) {
        setPosts([]);
        setPostCount(0);
        flash(err.message || 'بارگذاری مطالب وویس ناموفق بود', 'error');
      }
    },
    [flash, query, listPage],
  );

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        const data = await adminApi.listBlogPosts({
          page: listPage,
          page_size: VOICE_LIST_SIZE,
          q: query.trim() || undefined,
          has_voice: 1,
        });
        if (cancelled) return;
        const { results, count } = unwrapList(data);
        setPosts(results || []);
        setPostCount(count);
      } catch (err) {
        if (cancelled) return;
        setPosts([]);
        setPostCount(0);
        flash(err.message || 'بارگذاری مطالب وویس ناموفق بود', 'error');
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query, listPage, flash]);

  const resetDraft = () => {
    setDraft({ ...EMPTY_VOICE_DRAFT });
    setError('');
  };

  const openExisting = async (post) => {
    setBusy(true);
    setError('');
    try {
      const full = await adminApi.getBlogPost(post.slug);
      setDraft(voicePostToDraft(full || post));
      flash('مطلب وویس برای ویرایش بارگذاری شد.', 'info');
    } catch (err) {
      setError(err.message || 'بارگذاری مطلب ناموفق بود');
      flash(err.message || 'بارگذاری مطلب ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async () => {
    if (!draft?.titleFa?.trim() || !draft?.bodyFa?.trim()) {
      flash('عنوان و متن لازم است.', 'error');
      return;
    }
    if (voiceRequired(draft)) {
      flash('فایل وویس لازم است.', 'error');
      return;
    }
    const isPublished = draft.isPublished !== false;
    if (voiceCoverRequired(draft, isPublished)) {
      flash('برای انتشار، تصویر کاور لازم است.', 'error');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (draft.existing && draft.slug) {
        await adminApi.updateBlogPost(draft.slug, voiceSavePayload(draft, isPublished));
        const live = `https://coremega.ir/blog/${draft.slug}`;
        flash(`وویس در لیست بلاگ ذخیره شد — ${live}`, 'success');
      } else {
        const res = await adminApi.publishBlogWriter(voicePublishPayload(draft, isPublished));
        const path = res.post?.path || `/blog/${res.post?.slug}`;
        const live = path.startsWith('http') ? path : `https://coremega.ir${path}`;
        flash(`وویس به‌عنوان مطلب بلاگ ثبت شد — ${live}`, 'success');
      }
      resetDraft();
      await loadPosts(query, listPage);
    } catch (err) {
      setError(err.message || 'ثبت مطلب وویس ناموفق بود');
      flash(err.message || 'ثبت مطلب وویس ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    setListPage(1);
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بلاگ وویس</h2>
          <p className="muted">
            وویس، عکس و متن را همین‌جا بگذار؛ با ثبت، به‌عنوان یک مطلب در لیست بلاگ
            ذخیره می‌شود.
          </p>
          <MoreInfo>
            فرمت‌های مجاز: MP3، M4A، AAC، OGG، WAV، WEBM یا یک ZIP از همین‌ها —
            حداکثر ۲۰۰ مگابایت. از ZIP فقط فایل‌های صوتی استخراج می‌شود (تا ۱۰۰
            فایل). بعد از ثبت، مطلب در صفحهٔ بلاگ سایت دیده می‌شود و پلیر صدا روی
            همان صفحه پخش می‌شود.
          </MoreInfo>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}

      <div className="admin-writer-layout is-drafting">
        <div className="admin-writer-main">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>
                <span className="admin-panel-step">۱</span>
                {draft.existing ? 'ویرایش مطلب وویس' : 'ثبت مطلب وویس'}
              </h3>
              {draft.existing ? (
                <p className="admin-writer-chip" dir="ltr">
                  {draft.slug}
                </p>
              ) : null}
            </div>

            <div className="admin-form-grid">
              <label className="admin-field full">
                <span>عنوان</span>
                <input
                  value={draft.titleFa}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, titleFa: e.target.value }))
                  }
                  disabled={busy}
                  placeholder="مثلاً: توضیح قیمت FC 27"
                />
              </label>
              <label className="admin-field">
                <span>اسلاگ {draft.existing ? '(ثابت)' : '(خالی = خودکار)'}</span>
                <input
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, slug: e.target.value }))
                  }
                  placeholder="voice-fc-27"
                  disabled={busy || draft.existing}
                  dir="ltr"
                />
              </label>
              <label className="admin-field">
                <span>شناسه بازی (اختیاری)</span>
                <input
                  value={draft.gameId}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, gameId: e.target.value }))
                  }
                  disabled={busy}
                  dir="ltr"
                  placeholder="ps-ea-fc-27"
                />
              </label>
              <label className="admin-field full">
                <span>خلاصه</span>
                <textarea
                  rows={2}
                  value={draft.excerptFa}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, excerptFa: e.target.value }))
                  }
                  disabled={busy}
                />
              </label>
              <ImageUploadField
                label="عکس کاور"
                value={draft.coverImage}
                onChange={(v) => setDraft((d) => ({ ...d, coverImage: v }))}
                onUploaded={() => flash('کاور آپلود شد.', 'success')}
                folder="blog"
                placeholder="/media/blog/… یا https://…"
                previewClassName="admin-thumb-wide"
                wide
              />
              <AudioUploadField
                label="فایل وویس"
                value={draft.voiceUrl}
                onChange={(v) => setDraft((d) => ({ ...d, voiceUrl: v }))}
                onUploaded={(next) => {
                  const n = splitVoiceUrls(next).length;
                  flash(
                    n > 1 ? `${n} فایل از ZIP استخراج شد.` : 'وویس آپلود شد.',
                    'success',
                  );
                }}
                folder="voice"
              />
              <label className="admin-field">
                <span>انتشار روی سایت</span>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isPublished)}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, isPublished: e.target.checked }))
                    }
                    disabled={busy}
                  />
                  منتشر شود
                </label>
              </label>
              <label className="admin-field full admin-writer-mono">
                <span>متن مطلب</span>
                <textarea
                  rows={8}
                  value={draft.bodyFa}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, bodyFa: e.target.value }))
                  }
                  disabled={busy}
                  placeholder="متن را همین‌جا بنویس؛ اگر HTML نگذاری، پاراگراف می‌شود."
                />
              </label>
            </div>

            <div className="admin-writer-actions">
              <button
                type="button"
                className="btn-accent"
                disabled={busy}
                onClick={onSubmit}
              >
                {draft.existing ? 'ذخیره روی سایت' : 'ثبت در لیست بلاگ'}
              </button>
              {draft.existing ? (
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={resetDraft}
                >
                  مطلب جدید
                </button>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="admin-writer-side">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>مطالب وویس</h3>
            </div>
            <form className="admin-writer-search" onSubmit={onSearch}>
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setListPage(1);
                }}
                placeholder="عنوان یا اسلاگ مطلب وویس"
                disabled={busy}
              />
              <button type="submit" className="btn-ghost" disabled={busy}>
                پیدا کن
              </button>
            </form>
            {postCount > 0 ? (
              <p className="muted small">
                {posts.length === postCount
                  ? `${postCount} مطلب وویس`
                  : `${posts.length} از ${postCount} مطلب وویس`}
              </p>
            ) : null}
            {posts.length === 0 ? (
              <p className="muted small">هنوز مطلب وویسی ثبت نشده.</p>
            ) : (
              <ul className="admin-inspire-list">
                {posts.map((post) => (
                  <li key={post.slug}>
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={busy}
                      onClick={() => openExisting(post)}
                    >
                      ویرایش
                    </button>
                    <div>
                      <div className="admin-inspire-title">
                        {post.titleFa || post.title || post.slug}
                      </div>
                      <div className="admin-inspire-meta" dir="ltr">
                        {post.slug}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              page={listPage}
              count={postCount}
              pageSize={VOICE_LIST_SIZE}
              onChange={setListPage}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
