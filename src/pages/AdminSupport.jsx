import { useCallback, useEffect, useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminApi } from '../services/adminApi';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import { limitAttachments, ticketFormData, validateStaffTicket, ATTACHMENT_ACCEPT } from '../utils/supportForm';
import Pagination from '../components/Pagination';
import SegmentedTabs from '../components/SegmentedTabs';
import Select from '../components/Select';
import EmptyState from '../components/EmptyState';
import ModalSheet from '../components/ModalSheet';
import ModalCloseButton from '../components/ModalCloseButton';

const STATUS_TABS = [
  { id: 'all', label: 'همه' },
  { id: 'open', label: 'در انتظار' },
  { id: 'answered', label: 'پاسخ‌داده‌شده' },
  { id: 'closed', label: 'بسته' },
];

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fa-IR');
  } catch {
    return iso;
  }
}

function userLine(user) {
  if (!user) return '—';
  return [user.name, user.username ? `@${user.username}` : '', user.phone].filter(Boolean).join(' · ');
}

export default function AdminSupport() {
  const { flash } = useAdminAuth();
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [reply, setReply] = useState('');
  const [replyFiles, setReplyFiles] = useState([]);
  const [confirmClose, setConfirmClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [userHits, setUserHits] = useState([]);
  const [draft, setDraft] = useState({ userId: '', userLabel: '', category: '', subject: '', body: '' });
  const [draftFiles, setDraftFiles] = useState([]);

  useEffect(() => {
    adminApi
      .listSupportCategories()
      .then((rows) => setCategories(Array.isArray(rows) ? rows : []))
      .catch((err) => flash(err.message || 'دسته‌ها بارگذاری نشد.', 'error'));
  }, [flash]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.listSupportTickets({
        category: category === 'all' ? undefined : category,
        status: status === 'all' ? undefined : status,
        q: q.trim() || undefined,
        page,
        page_size: ADMIN_PAGE_SIZE,
      });
      const list = unwrapList(data);
      setItems(list.results);
      setCount(list.count);
    } catch (err) {
      flash(err.message || 'تیکت‌ها بارگذاری نشد.', 'error');
    } finally {
      setLoading(false);
    }
  }, [category, status, q, page, flash]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [category, status, q]);

  useEffect(() => {
    if (!createOpen) return undefined;
    const query = userQuery.trim();
    if (query.length < 2) {
      setUserHits([]);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      adminApi
        .listUsers({ q: query, page_size: 8 })
        .then((data) => setUserHits(unwrapList(data).results))
        .catch(() => setUserHits([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [userQuery, createOpen]);

  const openTicket = async (id) => {
    setConfirmClose(false);
    setReply('');
    setReplyFiles([]);
    try {
      const data = await adminApi.getSupportTicket(id);
      setDetail(data);
    } catch (err) {
      flash(err.message || 'تیکت باز نشد.', 'error');
    }
  };

  const onReplyFiles = (list) => {
    const next = limitAttachments(replyFiles, list);
    setReplyFiles(next.files);
    if (next.error) flash(next.error, 'error');
  };

  const sendReply = async (event) => {
    event.preventDefault();
    const problem = validateStaffTicket({
      userId: detail?.user?.id || '1',
      category: detail?.category?.slug || 'other',
      subject: detail?.subject || 'پاسخ',
      body: reply,
    });
    if (!String(reply || '').trim()) {
      flash('متن پاسخ را بنویس.', 'error');
      return;
    }
    if (problem && problem.includes('حداکثر')) {
      flash(problem, 'error');
      return;
    }
    setBusy(true);
    flash('در حال ثبت پاسخ…', 'pending');
    try {
      const next = await adminApi.replySupportTicket(
        detail.id,
        ticketFormData({ body: reply, files: replyFiles }),
      );
      setDetail(next);
      setReply('');
      setReplyFiles([]);
      flash('پاسخ ثبت شد و به کاربر اطلاع داده شد.', 'success');
      load();
    } catch (err) {
      flash(err.message || 'ثبت پاسخ ناموفق بود.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const closeTicket = async () => {
    setBusy(true);
    flash('در حال بستن تیکت…', 'pending');
    try {
      const next = await adminApi.closeSupportTicket(detail.id);
      setDetail(next);
      setConfirmClose(false);
      flash('تیکت بسته شد و به کاربر اطلاع داده شد.', 'success');
      load();
    } catch (err) {
      flash(err.message || 'بستن تیکت ناموفق بود.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const createTicket = async (event) => {
    event.preventDefault();
    const problem = validateStaffTicket(draft);
    if (problem) {
      flash(problem, 'error');
      return;
    }
    setBusy(true);
    flash('در حال ثبت تیکت…', 'pending');
    try {
      await adminApi.createSupportTicket(ticketFormData({ ...draft, files: draftFiles }));
      flash('تیکت برای کاربر ثبت شد و به او اطلاع داده می‌شود.', 'success');
      setCreateOpen(false);
      setDraft({ userId: '', userLabel: '', category: '', subject: '', body: '' });
      setDraftFiles([]);
      setUserQuery('');
      load();
    } catch (err) {
      flash(err.message || 'ثبت تیکت ناموفق بود.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const categoryTabs = [
    { id: 'all', label: 'همه موضوع‌ها' },
    ...categories.map((item) => ({ id: item.slug, label: item.title })),
  ];

  return (
    <div className="admin-support">
      <div className="admin-toolbar">
        <h2>پشتیبانی</h2>
        <button type="button" className="btn-accent" onClick={() => setCreateOpen(true)}>
          تیکت برای کاربر
        </button>
        <button type="button" className="btn-ghost" onClick={load}>
          بروزرسانی
        </button>
      </div>
      <SegmentedTabs
        ariaLabel="دسته موضوع"
        items={categoryTabs}
        value={category}
        onChange={setCategory}
      />
      <div className="admin-support__filters">
        <SegmentedTabs ariaLabel="وضعیت" items={STATUS_TABS} value={status} onChange={setStatus} />
        <input
          type="search"
          placeholder="عنوان، نام کاربری، شماره یا موبایل"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          aria-label="جستجوی تیکت"
        />
      </div>

      {loading ? <p className="muted">در حال بارگذاری…</p> : null}
      {!loading && items.length === 0 ? (
        <EmptyState title="تیکتی در این دسته نیست" />
      ) : null}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>شماره</th>
              <th>موضوع</th>
              <th>دسته</th>
              <th>کاربر</th>
              <th>وضعیت</th>
              <th>آخرین پیام</th>
            </tr>
          </thead>
          <tbody>
            {items.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <button type="button" className="btn-plain" onClick={() => openTicket(ticket.id)}>
                    {ticket.numberLabel}
                    {ticket.staffUnread ? ' · تازه' : ''}
                  </button>
                </td>
                <td>{ticket.subject}</td>
                <td>{ticket.category?.title}</td>
                <td>{userLine(ticket.user)}</td>
                <td>{ticket.statusLabel}</td>
                <td>{formatWhen(ticket.lastMessageAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} count={count} pageSize={ADMIN_PAGE_SIZE} onChange={setPage} />

      {detail ? (
        <ModalSheet onClose={() => setDetail(null)}>
          <div className="admin-sheet-head">
            <div>
              <strong>
                {detail.numberLabel} · {detail.subject}
              </strong>
              <p className="muted">
                {detail.category?.title} · {detail.statusLabel} · {userLine(detail.user)}
              </p>
            </div>
            <ModalCloseButton onClick={() => setDetail(null)} />
          </div>
          <div className="admin-support-thread">
            {(detail.messages || []).map((message) => (
              <article key={message.id} className={`admin-support-bubble is-${message.role}`}>
                <header>
                  <span>{message.authorName}</span>
                  <time>{formatWhen(message.createdAt)}</time>
                </header>
                <p>{message.body}</p>
                {message.attachments?.length ? (
                  <ul>
                    {message.attachments.map((file) => (
                      <li key={file.id}>
                        <a href={file.url} target="_blank" rel="noreferrer">
                          {file.isImage ? <img src={file.url} alt={file.originalName} /> : null}
                          <span>{file.originalName}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
          {detail.status === 'closed' ? (
            <p className="muted">این تیکت بسته شده.</p>
          ) : (
            <form onSubmit={sendReply} className="admin-support-reply">
              <label>
                پاسخ پشتیبانی
                <textarea
                  rows={4}
                  value={reply}
                  maxLength={4000}
                  onChange={(event) => setReply(event.target.value)}
                />
              </label>
              <input
                type="file"
                accept={ATTACHMENT_ACCEPT}
                multiple
                aria-label="پیوست پاسخ"
                onChange={(event) => {
                  onReplyFiles(Array.from(event.target.files || []));
                  event.target.value = '';
                }}
              />
              {replyFiles.length ? (
                <p className="muted">{replyFiles.map((file) => file.name).join('، ')}</p>
              ) : null}
              <div className="admin-modal-actions">
                <button className="btn-accent" type="submit" disabled={busy}>
                  ارسال پاسخ
                </button>
                {confirmClose ? (
                  <button className="btn-ghost" type="button" disabled={busy} onClick={closeTicket}>
                    تأیید بستن
                  </button>
                ) : (
                  <button className="btn-ghost" type="button" onClick={() => setConfirmClose(true)}>
                    بستن تیکت
                  </button>
                )}
              </div>
            </form>
          )}
        </ModalSheet>
      ) : null}

      {createOpen ? (
        <ModalSheet onClose={() => setCreateOpen(false)}>
          <div className="admin-sheet-head">
            <strong>تیکت برای کاربر</strong>
            <ModalCloseButton onClick={() => setCreateOpen(false)} />
          </div>
          <form onSubmit={createTicket} className="admin-support-reply">
            <label>
              جستجوی کاربر
              <input
                type="search"
                value={userQuery}
                placeholder="نام کاربری یا موبایل"
                onChange={(event) => setUserQuery(event.target.value)}
              />
            </label>
            {draft.userId ? <p>انتخاب‌شده: {draft.userLabel}</p> : null}
            {userHits.length ? (
              <ul className="admin-support-users">
                {userHits.map((user) => (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          userId: user.id,
                          userLabel: userLine({
                            name: [user.firstName || user.first_name, user.lastName || user.last_name]
                              .filter(Boolean)
                              .join(' '),
                            username: user.username,
                            phone: user.phone,
                          }),
                        }))
                      }
                    >
                      {user.username}
                      {user.phone ? ` · ${user.phone}` : ''}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <label>
              دسته موضوع
              <Select
                value={draft.category}
                onChange={(event) => setDraft((prev) => ({ ...prev, category: event.target.value }))}
                aria-label="دسته موضوع"
              >
                <option value="">انتخاب دسته</option>
                {categories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.title}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              عنوان
              <input
                value={draft.subject}
                maxLength={160}
                onChange={(event) => setDraft((prev) => ({ ...prev, subject: event.target.value }))}
              />
            </label>
            <label>
              شرح
              <textarea
                rows={4}
                maxLength={4000}
                value={draft.body}
                onChange={(event) => setDraft((prev) => ({ ...prev, body: event.target.value }))}
              />
            </label>
            <input
              type="file"
              accept={ATTACHMENT_ACCEPT}
              multiple
              aria-label="پیوست تیکت"
              onChange={(event) => {
                const next = limitAttachments(draftFiles, Array.from(event.target.files || []));
                setDraftFiles(next.files);
                if (next.error) flash(next.error, 'error');
                event.target.value = '';
              }}
            />
            <button className="btn-accent" type="submit" disabled={busy}>
              ثبت تیکت
            </button>
          </form>
        </ModalSheet>
      ) : null}
    </div>
  );
}
