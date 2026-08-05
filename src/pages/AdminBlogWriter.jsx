import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { unwrapList } from '../utils/pagination';
import MoreInfo from '../components/MoreInfo';
import ImageUploadField from '../components/ImageUploadField';

const EMPTY_DRAFT = {
  titleFa: '',
  bodyFa: '',
  excerptFa: '',
  gameId: '',
  gameTitle: '',
  slug: '',
  coverImage: '',
};

export default function AdminBlogWriter() {
  const { flash } = useAdminAuth();
  const [topic, setTopic] = useState('');
  const [newsContext, setNewsContext] = useState('');
  const [gameId, setGameId] = useState('');
  const [inspiration, setInspiration] = useState([]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadInspiration = useCallback(async () => {
    try {
      const data = await adminApi.listBlogPosts({ page: 1, page_size: 12 });
      const { results } = unwrapList(data);
      setInspiration(results || []);
    } catch {
      setInspiration([]);
    }
  }, []);

  useEffect(() => {
    loadInspiration();
  }, [loadInspiration]);

  const usePostAsContext = (post) => {
    setTopic(post.titleFa || post.title || '');
    setNewsContext(
      [post.titleFa || post.title, post.excerptFa || post.excerpt, post.sourceUrl]
        .filter(Boolean)
        .join('\n\n'),
    );
    if (post.relatedGameId) setGameId(post.relatedGameId);
    flash('زمینه از مطلب انتخاب‌شده پر شد.', 'info');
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
      flash('پیش‌نویس آماده شد — ویرایش کن و بعد منتشر کن.', 'success');
    } catch (err) {
      setError(err.message || 'پیش‌نویس ناموفق بود');
      flash(err.message || 'پیش‌نویس ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onPublish = async ({ published }) => {
    if (!draft?.titleFa?.trim() || !draft?.bodyFa?.trim()) {
      flash('عنوان و متن پیش‌نویس لازم است.', 'error');
      return;
    }
    if (published && !draft.coverImage?.trim()) {
      flash('برای انتشار، تصویر کاور بلاگ لازم است.', 'error');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await adminApi.publishBlogWriter({
        titleFa: draft.titleFa.trim(),
        bodyFa: draft.bodyFa.trim(),
        excerptFa: draft.excerptFa.trim(),
        gameId: draft.gameId.trim(),
        slug: draft.slug.trim(),
        coverImage: draft.coverImage.trim(),
        isPublished: published,
      });
      const path = res.post?.path || `/blog/${res.post?.slug}`;
      const live = path.startsWith('http') ? path : `https://coremega.ir${path}`;
      flash(
        published
          ? `منتشر شد — ${live}`
          : `به‌عنوان پیش‌نویس ذخیره شد — ${live}`,
        'success',
      );
      setDraft(null);
      setTopic('');
      setNewsContext('');
      await loadInspiration();
    } catch (err) {
      setError(err.message || 'انتشار ناموفق بود');
      flash(err.message || 'انتشار ناموفق بود', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>نویسنده دستی (گزینه دوم)</h2>
          <p className="muted">
            مکمل کراول بلاگ — مطلب اصلی با لیارا. مسیر اصلی همچنان کراول از سایت‌های معتبر است.
          </p>
          <MoreInfo>
            زمینهٔ خبر فقط الهام است (کپی/ترجمه ممنوع). بعد از انتشار در بخش اخبار بلاگ
            دیده می‌شود؛ کمربند «راهنمای خرید» مخصوص راهنماهای SEO از قبل seed‌شده است.
            برای CTA قیمت، شناسهٔ بازی کاتالوگ را درست پر کن.
          </MoreInfo>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}

      <div
        className={`admin-writer-layout${draft ? ' is-drafting' : ''}`}
      >
        <div className="admin-writer-main">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>
                <span className="admin-panel-step">۱</span>
                ورودی
              </h3>
            </div>

            <div className="admin-form-grid">
              <label className="admin-field full">
                <span>موضوع / زاویه مطلب</span>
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
                  value={busy ? 'در حال نوشتن با لیارا…' : 'آماده'}
                  readOnly
                  disabled
                />
              </label>
              <label className="admin-field full admin-writer-mono">
                <span>زمینهٔ خبر روز (فقط الهام)</span>
                <textarea
                  rows={5}
                  value={newsContext}
                  onChange={(e) => setNewsContext(e.target.value)}
                  placeholder="خلاصه یا لینک خبر Eurogamer / IGN …"
                  disabled={busy}
                />
              </label>
            </div>

            <div className="admin-writer-actions">
              <button
                type="button"
                className="btn-accent"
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
                  ویرایش و انتشار
                </h3>
                {draft.gameTitle ? (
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
                  <span>اسلاگ (خالی = خودکار)</span>
                  <input
                    value={draft.slug}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, slug: e.target.value }))
                    }
                    placeholder="gheymat-account-..."
                    disabled={busy}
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
                  label="تصویر کاور بلاگ"
                  value={draft.coverImage}
                  onChange={(v) =>
                    setDraft((d) => ({ ...d, coverImage: v }))
                  }
                  folder="blog"
                  placeholder="/media/blog/… یا https://…"
                  previewClassName="admin-thumb-wide"
                  wide
                />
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
                  onClick={() => onPublish({ published: true })}
                >
                  انتشار
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() => onPublish({ published: false })}
                >
                  ذخیرهٔ پیش‌نویس
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  دور انداختن
                </button>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="admin-writer-side">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h3>الهام از مطالب اخیر</h3>
            </div>
            {inspiration.length === 0 ? (
              <p className="muted small">مطلبی برای الهام نیست.</p>
            ) : (
              <ul className="admin-inspire-list">
                {inspiration.slice(0, 8).map((post) => (
                  <li key={post.slug}>
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={busy}
                      onClick={() => usePostAsContext(post)}
                    >
                      استفاده
                    </button>
                    <div>
                      <div className="admin-inspire-title">
                        {post.titleFa || post.title || post.slug}
                      </div>
                      {post.relatedGameId ? (
                        <div className="admin-inspire-meta" dir="ltr">
                          {post.relatedGameId}
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
