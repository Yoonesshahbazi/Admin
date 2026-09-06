import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import MoreInfo from '../components/MoreInfo';
import ImageUploadField from '../components/ImageUploadField';
import {
  EMPTY_DRAFT,
  coverRequired,
  existingSavePayload,
  postToDraft,
} from './blogWriterForm';

const WRITER_LIST_SIZE = 200;

export default function AdminBlogWriter() {
  const { flash } = useAdminAuth();
  const [topic, setTopic] = useState('');
  const [newsContext, setNewsContext] = useState('');
  const [gameId, setGameId] = useState('');
  const [posts, setPosts] = useState([]);
  const [postCount, setPostCount] = useState(0);
  const [query, setQuery] = useState('');
  const [listPage, setListPage] = useState(1);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadPosts = useCallback(async (q = query, pageNum = listPage) => {
    try {
      const data = await adminApi.listBlogPosts({
        page: pageNum,
        page_size: WRITER_LIST_SIZE,
        q: q.trim() || undefined,
      });
      const { results, count } = unwrapList(data);
      setPosts(results || []);
      setPostCount(count);
    } catch (err) {
      setPosts([]);
      setPostCount(0);
      flash(err.message || 'بارگذاری مطالب ناموفق بود', 'error');
    }
  }, [flash, query, listPage]);

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        const data = await adminApi.listBlogPosts({
          page: listPage,
          page_size: WRITER_LIST_SIZE,
          q: query.trim() || undefined,
        });
        if (cancelled) return;
        const { results, count } = unwrapList(data);
        setPosts(results || []);
        setPostCount(count);
      } catch (err) {
        if (cancelled) return;
        setPosts([]);
        setPostCount(0);
        flash(err.message || 'بارگذاری مطالب ناموفق بود', 'error');
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query, listPage, flash]);

  const startManual = () => {
    setDraft({
      ...EMPTY_DRAFT,
      gameId: gameId.trim(),
    });
    flash('فرم دستی باز شد — بدون لیارا ذخیره می‌شود.', 'info');
  };

  const openExisting = async (post) => {
    setBusy(true);
    setError('');
    try {
      const full = await adminApi.getBlogPost(post.slug);
      setDraft(postToDraft(full || post));
      setGameId(full?.relatedGameId || post.relatedGameId || '');
      flash('مطلب برای ویرایش دستی بارگذاری شد.', 'info');
    } catch (err) {
      setError(err.message || 'بارگذاری مطلب ناموفق بود');
      flash(err.message || 'بارگذاری مطلب ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onDraft = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await adminApi.draftBlogWriter({
        topic: topic.trim(),
        newsContext: newsContext.trim(),
        gameId: gameId.trim(),
      });
      setDraft({
        ...EMPTY_DRAFT,
        titleFa: res.titleFa || '',
        bodyFa: res.bodyFa || '',
        gameId: res.gameId || gameId.trim(),
        gameTitle: res.gameTitle || '',
      });
      flash('پیش‌نویس لیارا آماده شد — ویرایش کن و ذخیره کن.', 'success');
    } catch (err) {
      setError(err.message || 'پیش‌نویس ناموفق بود');
      flash(err.message || 'پیش‌نویس ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onSave = async ({ published } = {}) => {
    if (!draft?.titleFa?.trim() || !draft?.bodyFa?.trim()) {
      flash('عنوان و متن لازم است.', 'error');
      return;
    }
    const isPublished =
      published == null ? Boolean(draft.isPublished) : Boolean(published);
    if (coverRequired(draft, isPublished)) {
      flash('برای انتشار، تصویر کاور بلاگ لازم است.', 'error');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (draft.existing && draft.slug) {
        await adminApi.updateBlogPost(
          draft.slug,
          existingSavePayload(draft, isPublished),
        );
        const live = `https://coremega.ir/blog/${draft.slug}`;
        flash(`روی سایت ذخیره شد — ${live}`, 'success');
      } else {
        const res = await adminApi.publishBlogWriter({
          titleFa: draft.titleFa.trim(),
          bodyFa: draft.bodyFa.trim(),
          excerptFa: draft.excerptFa.trim(),
          gameId: draft.gameId.trim(),
          slug: draft.slug.trim(),
          coverImage: draft.coverImage.trim(),
          isPublished,
        });
        const path = res.post?.path || `/blog/${res.post?.slug}`;
        const live = path.startsWith('http') ? path : `https://coremega.ir${path}`;
        flash(
          isPublished ? `منتشر شد — ${live}` : `به‌عنوان پیش‌نویس ذخیره شد — ${live}`,
          'success',
        );
      }
      setDraft(null);
      setTopic('');
      setNewsContext('');
      await loadPosts(query, listPage);
    } catch (err) {
      setError(err.message || 'ذخیره ناموفق بود');
      flash(err.message || 'ذخیره ناموفق بود', 'error');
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
          <h2>نویسنده / ویرایش بلاگ</h2>
          <p className="muted">
            مطلب موجود سایت را همین‌جا ویرایش کن و ذخیره کن — بدون لیارا و بدون دیپلوی.
            ساخت پیش‌نویس با لیارا اختیاری است.
          </p>
          <MoreInfo>
            ذخیره روی دیتابیس زنده می‌رود و در سایت دیده می‌شود. مطالب ویرایش‌شده با
            کراول بعدی بازنویسی نمی‌شوند. برای مطلب جدید می‌توانی فرم دستی را باز کنی
            یا از لیارا پیش‌نویس بگیری.
          </MoreInfo>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}

      <div className={`admin-writer-layout${draft ? ' is-drafting' : ''}`}>
        <div className="admin-writer-main">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>
                <span className="admin-panel-step">۱</span>
                شروع کار
              </h3>
            </div>

            <div className="admin-form-grid">
              <label className="admin-field full">
                <span>موضوع (فقط اگر بخواهی با لیارا پیش‌نویس بگیری)</span>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="مثلاً: قبل خرید اکانت FC 27 این ۳ چیز را چک کن"
                  disabled={busy}
                />
              </label>
              <label className="admin-field">
                <span>شناسه بازی کاتالوگ</span>
                <input
                  value={gameId}
                  onChange={(e) => setGameId(e.target.value)}
                  placeholder="ps-ea-fc-27"
                  disabled={busy}
                />
              </label>
              <label className="admin-field">
                <span>وضعیت</span>
                <input
                  value={
                    busy
                      ? 'در حال کار…'
                      : draft?.existing
                        ? `ویرایش ${draft.slug}`
                        : draft
                          ? 'نوشته جدید'
                          : 'آماده'
                  }
                  readOnly
                  disabled
                />
              </label>
              <label className="admin-field full admin-writer-mono">
                <span>زمینهٔ خبر (فقط الهام لیارا)</span>
                <textarea
                  rows={4}
                  value={newsContext}
                  onChange={(e) => setNewsContext(e.target.value)}
                  placeholder="اختیاری — اگر لیارا نمی‌خواهی خالی بگذار"
                  disabled={busy}
                />
              </label>
            </div>

            <div className="admin-writer-actions">
              <button
                type="button"
                className="btn-accent"
                onClick={startManual}
                disabled={busy}
              >
                شروع نوشته دستی
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={onDraft}
                disabled={busy || (!topic.trim() && !newsContext.trim())}
              >
                {busy && !draft ? 'در حال نوشتن…' : 'ساخت پیش‌نویس با لیارا'}
              </button>
            </div>
          </section>

          {draft ? (
            <section className="admin-panel">
              <div className="admin-panel-head">
                <h3>
                  <span className="admin-panel-step">۲</span>
                  {draft.existing ? 'ویرایش مطلب سایت' : 'ویرایش و انتشار'}
                </h3>
                {draft.existing ? (
                  <p className="admin-writer-chip" dir="ltr">
                    {draft.slug}
                  </p>
                ) : draft.gameTitle ? (
                  <p className="admin-writer-chip">{draft.gameTitle}</p>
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
                  />
                </label>
                <label className="admin-field">
                  <span>اسلاگ {draft.existing ? '(ثابت)' : '(خالی = خودکار)'}</span>
                  <input
                    value={draft.slug}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, slug: e.target.value }))
                    }
                    placeholder="gheymat-account-..."
                    disabled={busy || draft.existing}
                    dir="ltr"
                  />
                </label>
                <label className="admin-field">
                  <span>شناسه بازی</span>
                  <input
                    value={draft.gameId}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, gameId: e.target.value }))
                    }
                    disabled={busy}
                    dir="ltr"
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
                  label="بارگذاری کاور بلاگ"
                  value={draft.coverImage}
                  onChange={(v) => setDraft((d) => ({ ...d, coverImage: v }))}
                  onUploaded={() => flash('کاور آپلود شد.', 'success')}
                  folder="blog"
                  placeholder="/media/blog/… یا https://…"
                  previewClassName="admin-thumb-wide"
                  wide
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
                  <span>متن HTML</span>
                  <textarea
                    rows={12}
                    value={draft.bodyFa}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, bodyFa: e.target.value }))
                    }
                    disabled={busy}
                  />
                </label>
              </div>

              <div className="admin-writer-actions">
                <button
                  type="button"
                  className="btn-accent"
                  disabled={busy}
                  onClick={() => onSave()}
                >
                  ذخیره روی سایت
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  انصراف
                </button>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="admin-writer-side">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>مطالب سایت</h3>
            </div>
            <form className="admin-writer-search" onSubmit={onSearch}>
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setListPage(1);
                }}
                placeholder="عنوان، اسلاگ، بازی یا متن مطلب"
                disabled={busy}
              />
              <button type="submit" className="btn-ghost" disabled={busy}>
                پیدا کن
              </button>
            </form>
            {postCount > 0 ? (
              <p className="muted small">
                {posts.length === postCount
                  ? `${postCount} مطلب`
                  : `${posts.length} از ${postCount} مطلب`}
              </p>
            ) : null}
            {posts.length === 0 ? (
              <p className="muted small">مطلبی پیدا نشد.</p>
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
                        {post.relatedGameId ? ` · ${post.relatedGameId}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              page={listPage}
              count={postCount}
              pageSize={WRITER_LIST_SIZE}
              onChange={setListPage}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
