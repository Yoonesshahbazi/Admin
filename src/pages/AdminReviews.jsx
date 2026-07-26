import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import Select from '../components/Select';
import SegmentedTabs from '../components/SegmentedTabs';
import EmptyState from '../components/EmptyState';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';

const EMPTY = {
  storeId: '',
  gameId: '',
  parentId: '',
  author: '',
  text: '',
  date: '',
  isPublished: true,
};

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
}

function ReviewsTab({
  items,
  count,
  page,
  setPage,
  stores,
  storeFilter,
  setStoreFilter,
  kindFilter,
  setKindFilter,
  q,
  setQ,
  loading,
  onReload,
  onEdit,
  onDelete,
  onOpenVotes,
  onCreate,
}) {
  return (
    <>
      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجو نویسنده، متن، بازی..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
          <option value="">همه فروشگاه‌ها</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nameFa || s.name}
            </option>
          ))}
        </Select>
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
          <option value="">همه (نظر + پاسخ)</option>
          <option value="root">فقط نظرات اصلی</option>
          <option value="replies">فقط پاسخ‌ها</option>
        </Select>
        <button type="button" className="btn-ghost" onClick={onReload}>
          بروزرسانی
        </button>
        <button
          type="button"
          className="btn-accent"
          onClick={onCreate}
          disabled={!stores.length}
        >
          نظر جدید
        </button>
      </div>

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>بازی / فروشگاه</th>
                  <th>نویسنده</th>
                  <th>متن</th>
                  <th>رأی</th>
                  <th>وضعیت</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="reviews"
                        title="نظری یافت نشد"
                        description="نظری برای نمایش نیست."
                      />
                    </td>
                  </tr>
                )}
                {items.map((r) => (
                  <tr key={r.id} className={r.parentId ? 'admin-row-reply' : ''}>
                    <td>
                      <div>
                        <strong>{r.gameTitle || r.gameId || '—'}</strong>
                      </div>
                      <div className="muted small">{r.storeName || r.storeId}</div>
                      {r.parentId ? (
                        <div className="admin-badge soft">پاسخ به #{r.parentId}</div>
                      ) : null}
                    </td>
                    <td>
                      <strong>{r.author}</strong>
                      {r.username ? (
                        <div className="muted small">@{r.username}</div>
                      ) : null}
                      {r.date && <div className="muted small">{r.date}</div>}
                    </td>
                    <td className="admin-clip">{r.text}</td>
                    <td dir="ltr" className="admin-votes-cell">
                      <span title="لایک">▲ {r.likesCount ?? 0}</span>
                      <span title="دیسلایک">▼ {r.dislikesCount ?? 0}</span>
                      <span className="muted small">پاسخ: {r.replyCount ?? 0}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.15rem 0.45rem', fontSize: '0.75rem' }}
                        onClick={() => onOpenVotes(r.id)}
                      >
                        جزئیات رأی
                      </button>
                    </td>
                    <td>
                      {r.isPublished ? (
                        <span className="admin-badge">منتشر</span>
                      ) : (
                        <span className="admin-badge soft">پیش‌نویس</span>
                      )}
                    </td>
                    <td className="admin-actions">
                      <div className="admin-actions-inner">
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => onEdit(r)}
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => onDelete(r.id)}
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            count={count}
            pageSize={ADMIN_PAGE_SIZE}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

function VotesTab({
  items,
  count,
  page,
  setPage,
  reviewFilter,
  setReviewFilter,
  voteFilter,
  setVoteFilter,
  loading,
  onReload,
  onDelete,
  busyId,
}) {
  return (
    <>
      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="شناسه نظر"
          value={reviewFilter}
          onChange={(e) => setReviewFilter(e.target.value.trim())}
          dir="ltr"
        />
        <Select value={voteFilter} onChange={(e) => setVoteFilter(e.target.value)}>
          <option value="">همه رأی‌ها</option>
          <option value="like">فقط لایک</option>
          <option value="dislike">فقط دیسلایک</option>
        </Select>
        <button type="button" className="btn-ghost" onClick={onReload} disabled={loading}>
          تازه‌سازی
        </button>
      </div>

      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>نظر</th>
                  <th>رأی</th>
                  <th>بازدیدکننده</th>
                  <th>کاربر</th>
                  <th>زمان</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="admin-empty-cell">
                      <EmptyState
                        variant="table"
                        icon="reviews"
                        title="رأیی یافت نشد"
                        description="رأیی برای نمایش نیست."
                      />
                    </td>
                  </tr>
                )}
                {items.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>#{v.reviewId}</strong>
                      <div className="muted small">{v.reviewAuthor}</div>
                      <div className="admin-clip">{v.reviewText}</div>
                    </td>
                    <td>
                      {v.voteLabel === 'like' || v.vote === 1 ? (
                        <span className="admin-badge">لایک</span>
                      ) : (
                        <span className="admin-badge soft">دیسلایک</span>
                      )}
                    </td>
                    <td dir="ltr">
                      <code className="small">{v.visitorKey}</code>
                    </td>
                    <td>{v.username ? `@${v.username}` : '—'}</td>
                    <td>{formatDate(v.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={busyId === v.id}
                        onClick={() => onDelete(v.id)}
                      >
                        {busyId === v.id ? '...' : 'حذف'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            count={count}
            pageSize={ADMIN_PAGE_SIZE}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

export default function AdminReviews() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'votes' ? 'votes' : 'reviews';
  const reviewFilter = params.get('review') || '';
  const voteFilter = params.get('vote') || '';

  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [stores, setStores] = useState([]);
  const [storeFilter, setStoreFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const setTab = (next) => {
    const p = new URLSearchParams(params);
    if (next === 'votes') p.set('tab', 'votes');
    else p.delete('tab');
    if (next !== 'votes') {
      p.delete('review');
      p.delete('vote');
    }
    setParams(p);
    setPage(1);
  };

  const setReviewFilter = (value) => {
    const p = new URLSearchParams(params);
    p.set('tab', 'votes');
    if (value) p.set('review', value);
    else p.delete('review');
    setParams(p);
  };

  const setVoteFilter = (value) => {
    const p = new URLSearchParams(params);
    p.set('tab', 'votes');
    if (value) p.set('vote', value);
    else p.delete('vote');
    setParams(p);
  };

  useEffect(() => {
    setPage(1);
  }, [storeFilter, kindFilter, q, tab, reviewFilter, voteFilter]);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page, page_size: ADMIN_PAGE_SIZE };
      if (storeFilter) query.store = storeFilter;
      if (kindFilter) query.kind = kindFilter;
      if (q.trim()) query.q = q.trim();
      const [reviews, storeList] = await Promise.all([
        adminApi.listReviews(query),
        adminApi.listStores({ page_size: 500 }),
      ]);
      const { results, count: total } = unwrapList(reviews);
      setItems(results);
      setCount(total);
      setStores(unwrapList(storeList).results);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [storeFilter, kindFilter, q, page]);

  const loadVotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page, page_size: ADMIN_PAGE_SIZE };
      if (reviewFilter) query.review = reviewFilter;
      if (voteFilter) query.vote = voteFilter;
      const data = await adminApi.listReviewVotes(query);
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, reviewFilter, voteFilter]);

  useEffect(() => {
    if (tab === 'votes') loadVotes();
    else loadReviews();
  }, [tab, loadReviews, loadVotes]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY,
      storeId: stores[0]?.id || '',
    });
  };

  const openEdit = (review) => {
    setEditingId(review.id);
    setForm({
      storeId: review.storeId || '',
      gameId: review.gameId || '',
      parentId: review.parentId || '',
      author: review.author || '',
      text: review.text || '',
      date: review.date || '',
      isPublished: review.isPublished !== false,
    });
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        storeId: form.storeId,
        gameId: form.gameId.trim() || null,
        parentId: form.parentId ? Number(form.parentId) : null,
        author: form.author.trim(),
        text: form.text.trim(),
        date: form.date.trim(),
        isPublished: form.isPublished,
        rating: 0,
      };
      if (editingId) await adminApi.updateReview(editingId, payload);
      else await adminApi.createReview(payload);
      closeForm();
      await loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onDeleteReview = async (id) => {
    if (!window.confirm('این نظر حذف شود؟')) return;
    try {
      await adminApi.deleteReview(id);
      await loadReviews();
    } catch (err) {
      setError(err.message);
    }
  };

  const onDeleteVote = async (id) => {
    if (!window.confirm('این رأی حذف شود و از شمارنده کم شود؟')) return;
    setBusyId(id);
    try {
      await adminApi.deleteReviewVote(id);
      await loadVotes();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>نظرات و رأی‌ها</h2>
          <p className="muted">
            {tab === 'votes'
              ? `${count} رأی لایک/دیسلایک`
              : `${count} نظر · لایک، پاسخ و بازی مرتبط`}
          </p>
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="نظرات و رأی‌ها"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'reviews', label: 'نظرات' },
          { id: 'votes', label: 'رأی‌ها' },
        ]}
      />

      {error && <div className="admin-alert">{error}</div>}

      {tab === 'votes' ? (
        <VotesTab
          items={items}
          count={count}
          page={page}
          setPage={setPage}
          reviewFilter={reviewFilter}
          setReviewFilter={setReviewFilter}
          voteFilter={voteFilter}
          setVoteFilter={setVoteFilter}
          loading={loading}
          onReload={loadVotes}
          onDelete={onDeleteVote}
          busyId={busyId}
        />
      ) : (
        <ReviewsTab
          items={items}
          count={count}
          page={page}
          setPage={setPage}
          stores={stores}
          storeFilter={storeFilter}
          setStoreFilter={setStoreFilter}
          kindFilter={kindFilter}
          setKindFilter={setKindFilter}
          q={q}
          setQ={setQ}
          loading={loading}
          onReload={loadReviews}
          onEdit={openEdit}
          onDelete={onDeleteReview}
          onOpenVotes={(id) => {
            const p = new URLSearchParams();
            p.set('tab', 'votes');
            p.set('review', String(id));
            setParams(p);
            setPage(1);
          }}
          onCreate={openCreate}
        />
      )}

      {form && (
        <ModalSheet onClose={closeForm}>
          <form className="admin-modal" onSubmit={onSave}>
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش نظر' : 'نظر جدید'}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>

            <div className="admin-form-grid">
              <div className="admin-field">
                <span>فروشگاه</span>
                <Select
                  value={form.storeId}
                  onChange={(e) => setField('storeId', e.target.value)}
                  required
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameFa || s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <label className="admin-field">
                <span>شناسه بازی (اختیاری)</span>
                <input
                  value={form.gameId}
                  onChange={(e) => setField('gameId', e.target.value)}
                  placeholder="مثلاً ps-lastus2"
                  dir="ltr"
                />
              </label>
              <label className="admin-field">
                <span>شناسه نظر والد (برای پاسخ)</span>
                <input
                  value={form.parentId}
                  onChange={(e) => setField('parentId', e.target.value)}
                  placeholder="خالی = نظر اصلی"
                  dir="ltr"
                />
              </label>
              <label className="admin-field">
                <span>نویسنده</span>
                <input
                  value={form.author}
                  onChange={(e) => setField('author', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>تاریخ نمایشی</span>
                <input
                  value={form.date}
                  onChange={(e) => setField('date', e.target.value)}
                  placeholder="مثلاً ۱۴۰۴/۰۵/۱۴"
                />
              </label>
              <label className="admin-field full">
                <span>متن نظر</span>
                <textarea
                  rows={4}
                  value={form.text}
                  onChange={(e) => setField('text', e.target.value)}
                  required
                />
              </label>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setField('isPublished', e.target.checked)}
                />
                منتشر شود
              </label>
            </div>

            <div className="admin-modal-actions">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy ? 'ذخیره...' : 'ذخیره'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
