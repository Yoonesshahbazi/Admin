import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminAuth } from '../context/AdminAuthContext';
import { unwrapList } from '../utils/pagination';
import MoreInfo from '../components/MoreInfo';

const EMPTY_DRAFT = {
  titleFa: '',
  bodyFa: '',
  excerptFa: '',
  gameId: '',
  gameTitle: '',
  slug: '',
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
    setBusy(true);
    setError('');
    try {
      const res = await adminApi.publishBlogWriter({
        titleFa: draft.titleFa.trim(),
        bodyFa: draft.bodyFa.trim(),
        excerptFa: draft.excerptFa.trim(),
        gameId: draft.gameId.trim(),
        slug: draft.slug.trim(),
        isPublished: published,
      });
      const path = res.post?.path || `/blog/${res.post?.slug}`;
      flash(
        published
          ? `منتشر شد: ${path}`
          : `به‌عنوان پیش‌نویس ذخیره شد: ${path}`,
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
          <h2>دستیار نویسنده بلاگ</h2>
          <MoreInfo>
            با API لیارا یک مطلب اصلی به نام کورمگا می‌نویسد (نه ترجمهٔ خبر). زاویه:
            ظرفیت / قیمت / خرید اکانت قانونی. بعد از پیش‌نویس می‌توانی ویرایش و منتشر کنی.
          </MoreInfo>
        </div>
      </div>

      {error ? <div className="admin-alert">{error}</div> : null}

      <section className="admin-card" style={{ marginBottom: '1rem' }}>
        <h3>۱) ورودی</h3>
        <label className="admin-field">
          <span>موضوع / زاویه مطلب</span>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="مثلاً: قبل خرید اکانت FC 27 این ۳ چیز را چک کن"
            disabled={busy}
          />
        </label>
        <label className="admin-field">
          <span>شناسه بازی کاتالوگ (اختیاری)</span>
          <input
            value={gameId}
            onChange={(e) => setGameId(e.target.value)}
            placeholder="ps-ea-fc-27"
            disabled={busy}
          />
        </label>
        <label className="admin-field">
          <span>زمینهٔ خبر روز (فقط الهام — کپی نمی‌شود)</span>
          <textarea
            rows={6}
            value={newsContext}
            onChange={(e) => setNewsContext(e.target.value)}
            placeholder="خلاصه یا لینک خبر Eurogamer / IGN …"
            disabled={busy}
          />
        </label>
        <div className="admin-actions-inner">
          <button
            type="button"
            className="btn-accent"
            onClick={onDraft}
            disabled={busy || (!topic.trim() && !newsContext.trim())}
          >
            {busy ? 'در حال نوشتن…' : 'ساخت پیش‌نویس با لیارا'}
          </button>
        </div>
      </section>

      {inspiration.length > 0 ? (
        <section className="admin-card" style={{ marginBottom: '1rem' }}>
          <h3>الهام از مطالب اخیر</h3>
          <ul className="admin-simple-list">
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
                <span>{post.titleFa || post.title || post.slug}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {draft ? (
        <section className="admin-card">
          <h3>۲) ویرایش و انتشار</h3>
          {draft.gameTitle ? (
            <p className="muted">بازی تشخیص‌داده‌شده: {draft.gameTitle}</p>
          ) : null}
          <label className="admin-field">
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
              onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value }))}
              placeholder="gheymat-account-..."
              disabled={busy}
            />
          </label>
          <label className="admin-field">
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
          <label className="admin-field">
            <span>متن HTML</span>
            <textarea
              rows={14}
              value={draft.bodyFa}
              onChange={(e) =>
                setDraft((d) => ({ ...d, bodyFa: e.target.value }))
              }
              disabled={busy}
            />
          </label>
          <div className="admin-actions-inner">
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
              ذخیرهٔ پیش‌نویس (بدون انتشار)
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
  );
}
