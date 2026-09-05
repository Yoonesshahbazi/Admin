import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { mediaUrl } from '../utils/media';
import { formatGameStock } from '../utils/gameStock';
import { ADMIN_PAGE_SIZE, unwrapList } from '../utils/pagination';
import Pagination from '../components/Pagination';
import ImageUploadField from '../components/ImageUploadField';
import Select from '../components/Select';
import EmptyState from '../components/EmptyState';
import MoreInfo from '../components/MoreInfo';
import ModalCloseButton from '../components/ModalCloseButton';
import ModalSheet from '../components/ModalSheet';
import { useAdminAuth } from '../context/AdminAuthContext';

const EMPTY = {
  id: '',
  title: '',
  titleFa: '',
  console: 'playstation',
  platforms: 'ps5',
  releaseYear: '',
  trending: false,
  featured: false,
  popular: false,
  goodValue: false,
  newest: false,
  score: '',
  legalAccount: true,
  cover: '',
  banner: '',
  description: '',
  // create-only: link game + capacities to a store
  storeId: '',
  capacity1Price: '',
  capacity1InStock: true,
  capacity2Price: '',
  capacity2InStock: true,
  capacity3Price: '',
  capacity3InStock: true,
};

function toForm(game) {
  return {
    id: game.id || '',
    title: game.title || '',
    titleFa: game.titleFa || '',
    console: game.console || 'playstation',
    platforms: Array.isArray(game.platforms) ? game.platforms.join(', ') : '',
    releaseYear: game.releaseYear ?? '',
    trending: Boolean(game.trending),
    featured: Boolean(game.featured),
    popular: Boolean(game.popular),
    goodValue: Boolean(game.goodValue ?? game.good_value),
    newest: Boolean(game.newest),
    score: game.score ?? '',
    legalAccount: game.legalAccount !== false,
    cover: game.cover || '',
    banner: game.banner || '',
    description: game.description || '',
  };
}

function toPayload(form, isCreate) {
  const payload = {
    title: form.title.trim(),
    titleFa: form.titleFa.trim(),
    console: form.console,
    platforms: form.platforms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    releaseYear: form.releaseYear === '' ? null : Number(form.releaseYear),
    trending: form.trending,
    featured: form.featured,
    popular: form.popular,
    goodValue: form.goodValue,
    newest: form.newest,
    score: form.score === '' ? null : Number(form.score),
    legalAccount: form.legalAccount,
    cover: form.cover.trim(),
    banner: form.banner.trim(),
    description: form.description.trim(),
  };
  if (isCreate) payload.id = form.id.trim();
  return payload;
}

function hasPersianScript(text) {
  return /[\u0600-\u06FF]/.test(text || '');
}

function StockCell({ game }) {
  const stock = formatGameStock(game);
  if (!stock.inStock) {
    return <span className="muted">{stock.label}</span>;
  }
  return (
    <div className="admin-badge-row">
      <span className="admin-badge success">موجود</span>
      <span className="admin-badge soft">{stock.capacityLabel}</span>
    </div>
  );
}

function SpecialBadges({ game }) {
  const badges = [];
  if (game.featured) badges.push({ key: 'featured', label: 'بنر' });
  if (game.trending) badges.push({ key: 'trending', label: 'ترند', soft: true });
  if (game.popular) badges.push({ key: 'popular', label: 'پرطرفدار' });
  if (game.goodValue || game.good_value) {
    badges.push({ key: 'goodValue', label: 'خوش‌قیمت', soft: true });
  }
  if (game.newest) badges.push({ key: 'newest', label: 'تازه‌ترین' });
  if (!badges.length) return <span className="muted">—</span>;
  return (
    <div className="admin-badge-row">
      {badges.map((b) => (
        <span key={b.key} className={b.soft ? 'admin-badge soft' : 'admin-badge'}>
          {b.label}
        </span>
      ))}
    </div>
  );
}

const CAP_SHORT = {
  1: 'ظرفیت ۱ · فقط آفلاین',
  2: 'ظرفیت ۲ · آنلاین و آفلاین',
  3: 'ظرفیت ۳ · فقط آنلاین',
};

function formatPrice(n) {
  if (n == null || n === '') return '—';
  return `${Number(n).toLocaleString('fa-IR')} تومان`;
}

/** Read-only: which stores + capacities are linked to this game. */
function GameStoreLinks({ gameId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    if (!gameId) {
      setGroups([]);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminApi.listOffers({
          game: gameId,
          page_size: 100,
        });
        const { results } = unwrapList(data);
        const byStore = new Map();
        for (const o of results) {
          const sid = o.storeId || o.store_id;
          if (!sid) continue;
          if (!byStore.has(sid)) {
            byStore.set(sid, {
              storeId: sid,
              storeName: o.storeName || o.store_name || sid,
              offers: [],
            });
          }
          byStore.get(sid).offers.push(o);
        }
        const sorted = [...byStore.values()].map((g) => ({
          ...g,
          offers: [...g.offers].sort(
            (a, b) => Number(a.capacity) - Number(b.capacity)
          ),
        }));
        sorted.sort((a, b) =>
          String(a.storeName).localeCompare(String(b.storeName), 'fa')
        );
        if (!cancelled) setGroups(sorted);
      } catch (e) {
        if (!cancelled) setError(e.message || 'بارگذاری فروشگاه‌ها ناموفق بود');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  return (
    <div className="admin-field full admin-readonly-block">
      <span>فروشگاه‌ها و ظرفیت‌ها (فقط مشاهده)</span>
      {loading && <p className="muted small">در حال بارگذاری لینک فروشگاه‌ها...</p>}
      {error && <div className="admin-alert">{error}</div>}
      {!loading && !error && groups.length === 0 && (
        <p className="muted small">هنوز به هیچ فروشگاهی وصل نشده (آفر موجود نیست).</p>
      )}
      {!loading && groups.length > 0 && (
        <ul className="admin-store-links">
          {groups.map((g) => {
            const inStock = g.offers.filter((o) => o.inStock !== false);
            const oos = g.offers.filter((o) => o.inStock === false);
            return (
              <li key={g.storeId} className="admin-store-link-card">
                <div className="admin-store-link-head">
                  <strong>{g.storeName}</strong>
                  <code>{g.storeId}</code>
                </div>
                <ul className="admin-cap-rows">
                  {inStock.map((o) => (
                    <li key={`${g.storeId}-${o.capacity}-${o.id}`}>
                      <span>{CAP_SHORT[o.capacity] || `ظرفیت ${o.capacity}`}</span>
                      <span className="admin-cap-price">{formatPrice(o.price)}</span>
                      <span className="admin-badge soft">موجود</span>
                    </li>
                  ))}
                  {oos.map((o) => (
                    <li key={`${g.storeId}-${o.capacity}-${o.id}`} className="is-oos">
                      <span>{CAP_SHORT[o.capacity] || `ظرفیت ${o.capacity}`}</span>
                      <span className="admin-cap-price">{formatPrice(o.price)}</span>
                      <span className="muted small">ناموجود</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function AdminGames() {
  const { flash } = useAdminAuth();
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [consoleFilter, setConsoleFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');
  const [stores, setStores] = useState([]);

  useEffect(() => {
    setPage(1);
  }, [q, consoleFilter, kindFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listGames({
        q: q.trim() || undefined,
        console: consoleFilter,
        store_kind: kindFilter !== 'all' ? kindFilter : undefined,
        page,
        page_size: ADMIN_PAGE_SIZE,
      });
      const { results, count: total } = unwrapList(data);
      setItems(results);
      setCount(total);
    } catch (e) {
      const msg = e.message || 'بارگذاری لیست بازی‌ها ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [q, consoleFilter, kindFilter, page, flash]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    adminApi
      .listStores({ page_size: 500 })
      .then((data) => setStores(unwrapList(data).results))
      .catch(() => setStores([]));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY,
      storeId: stores[0]?.id || '',
    });
  };

  const openEdit = (game) => {
    setEditingId(game.id);
    setForm(toForm(game));
  };

  const closeForm = () => setForm(null);

  const onSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const isCreate = !editingId;
      const payload = toPayload(form, isCreate);
      if (!payload.titleFa || !hasPersianScript(payload.titleFa)) {
        throw new Error(
          'عنوان فارسی الزامی است و باید حداقل یک حرف فارسی داشته باشد.',
        );
      }
      if (editingId) {
        await adminApi.updateGame(editingId, payload);
        setSuccess('بازی به‌روزرسانی شد.');
        flash('بازی به‌روزرسانی شد.', 'success');
      } else {
        const storeId = (form.storeId || '').trim();
        if (!storeId) {
          throw new Error('فروشگاه برای اتصال بازی الزامی است.');
        }
        const offers = [];
        for (const cap of [1, 2, 3]) {
          const price = form[`capacity${cap}Price`];
          if (price === '' || price == null) continue;
          const n = Number(price);
          if (!Number.isFinite(n) || n <= 0) continue;
          offers.push({
            capacity: cap,
            price: Math.round(n),
            inStock: Boolean(form[`capacity${cap}InStock`]),
          });
        }
        if (!offers.length) {
          throw new Error('حداقل یک ظرفیت با قیمت برای اتصال به فروشگاه وارد کنید.');
        }
        await adminApi.createGame(payload);
        const gameId = payload.id;
        let linked = 0;
        for (const o of offers) {
          await adminApi.createOffer({
            gameId,
            storeId,
            capacity: o.capacity,
            price: o.price,
            inStock: o.inStock,
            productUrl: '',
            productTitle: payload.titleFa || payload.title,
          });
          linked += 1;
        }
        const storeLabel =
          stores.find((s) => s.id === storeId)?.nameFa ||
          stores.find((s) => s.id === storeId)?.name ||
          storeId;
        setSuccess(
          `بازی ساخته شد و با ${linked} ظرفیت به فروشگاه «${storeLabel}» متصل شد.`,
        );
        flash(
          `بازی ساخته شد و با ${linked} ظرفیت به فروشگاه «${storeLabel}» متصل شد.`,
          'success',
        );
      }
      closeForm();
      await load();
    } catch (err) {
      const msg = err.message || 'ذخیره ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(`بازی «${id}» حذف شود؟`)) return;
    setBusy(true);
    setError('');
    try {
      await adminApi.deleteGame(id);
      flash('بازی حذف شد.', 'success');
      await load();
    } catch (err) {
      const msg = err.message || 'حذف ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>بازی‌ها</h2>
          <MoreInfo>
            مدیریت کاتالوگ بازی‌ها، لیبل‌های ویژه و اتصال اولیه به فروشگاه.
            با فیلتر «بازی‌های تلگرامی» فقط بازی‌هایی که از فروشگاه حضوری
            تلگرام قیمت دارند دیده می‌شوند.
          </MoreInfo>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn-accent" onClick={openCreate}>
            بازی جدید
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="جستجو..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select value={consoleFilter} onChange={(e) => setConsoleFilter(e.target.value)}>
          <option value="all">همه کنسول‌ها</option>
          <option value="playstation">PlayStation</option>
          <option value="xbox">Xbox</option>
        </Select>
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
          <option value="all">همه منابع</option>
          <option value="online">فروشگاه آنلاین</option>
          <option value="physical">حضوری (سایت + آدرس)</option>
        </Select>
      </div>

      {error && <div className="admin-alert">{error}</div>}
      {success && <div className="admin-alert admin-alert-ok">{success}</div>}
      {loading ? (
        <p className="muted">در حال بارگذاری...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>کاور</th>
                  <th>شناسه</th>
                  <th>عنوان</th>
                  <th>کنسول</th>
                  <th>موجودی</th>
                  <th>ویژه</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-cell">
                      {error ? (
                        <p className="muted">لیست بازی‌ها بارگذاری نشد.</p>
                      ) : (
                        <EmptyState
                          variant="table"
                          icon="games"
                          title="بازی‌ای یافت نشد"
                          description="بازی جدید بساز یا عبارت جستجو را عوض کن."
                        />
                      )}
                    </td>
                  </tr>
                ) : (
                  items.map((g) => (
                    <tr key={g.id}>
                      <td>
                        {g.cover ? (
                          <img
                            src={mediaUrl(g.cover)}
                            alt=""
                            className="admin-thumb"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <code>{g.id}</code>
                      </td>
                      <td>
                        <strong>{g.titleFa || g.title}</strong>
                        <div className="muted small">{g.title}</div>
                      </td>
                      <td>{g.console === 'xbox' ? 'Xbox' : 'PS'}</td>
                      <td>
                        <StockCell game={g} />
                      </td>
                      <td>
                        <SpecialBadges game={g} />
                      </td>
                      <td className="admin-actions">
                        <div className="admin-actions-inner">
                          <button type="button" className="btn-ghost" onClick={() => openEdit(g)}>
                            ویرایش
                          </button>
                          <button type="button" className="btn-danger" onClick={() => onDelete(g.id)}>
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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

      {form && (
        <ModalSheet onClose={closeForm}>
          <form className="admin-modal" onSubmit={onSave}>
            <div className="admin-modal-head">
              <h3>{editingId ? 'ویرایش بازی' : 'بازی جدید'}</h3>
              <ModalCloseButton onClick={closeForm} />
            </div>

            <div className="admin-form-grid">
              {!editingId && (
                <label className="admin-field">
                  <span>شناسه (slug)</span>
                  <input
                    value={form.id}
                    onChange={(e) => setField('id', e.target.value)}
                    required
                    placeholder="مثلاً borderlands-4"
                  />
                </label>
              )}
              <label className="admin-field">
                <span>عنوان انگلیسی</span>
                <input
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  required
                />
              </label>
              <label className="admin-field">
                <span>عنوان فارسی</span>
                <input
                  value={form.titleFa}
                  onChange={(e) => setField('titleFa', e.target.value)}
                  required
                  placeholder="مثلاً اسپایدرمن ۲"
                />
                <small className="muted">
                  اجباری — باید شامل حروف فارسی باشد (نه فقط کپی انگلیسی).
                </small>
              </label>
              <div className="admin-field">
                <span>کنسول</span>
                <Select
                  value={form.console}
                  onChange={(e) => setField('console', e.target.value)}
                >
                  <option value="playstation">PlayStation</option>
                  <option value="xbox">Xbox</option>
                </Select>
              </div>
              <label className="admin-field">
                <span>پلتفرم‌ها (با کاما)</span>
                <input
                  value={form.platforms}
                  onChange={(e) => setField('platforms', e.target.value)}
                  placeholder="ps5, ps4"
                />
              </label>
              <label className="admin-field">
                <span>سال انتشار</span>
                <input
                  type="number"
                  value={form.releaseYear}
                  onChange={(e) => setField('releaseYear', e.target.value)}
                />
              </label>
              <label className="admin-field">
                <span>امتیاز</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.score}
                  onChange={(e) => setField('score', e.target.value)}
                />
              </label>
              <ImageUploadField
                label="کاور"
                value={form.cover}
                onChange={(v) => setField('cover', v)}
                folder="covers"
                placeholder="/covers/… یا https://…"
                previewClassName="admin-thumb"
              />
              <ImageUploadField
                label="بنر"
                value={form.banner}
                onChange={(v) => setField('banner', v)}
                folder="banners"
                placeholder="/banners/… یا https://…"
                previewClassName="admin-thumb-wide"
                wide
              />
              <label className="admin-field full">
                <span>توضیحات</span>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                />
              </label>

              <div className="admin-field full">
                <span>ویژه</span>
                <div className="admin-check-grid">
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setField('featured', e.target.checked)}
                    />
                    بنر (کاروسل)
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.trending}
                      onChange={(e) => setField('trending', e.target.checked)}
                    />
                    ترند
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.popular}
                      onChange={(e) => setField('popular', e.target.checked)}
                    />
                    پرطرفدار
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.goodValue}
                      onChange={(e) => setField('goodValue', e.target.checked)}
                    />
                    خوش‌قیمت
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.newest}
                      onChange={(e) => setField('newest', e.target.checked)}
                    />
                    تازه‌ترین
                  </label>
                  <label className="admin-check">
                    <input
                      type="checkbox"
                      checked={form.legalAccount}
                      onChange={(e) => setField('legalAccount', e.target.checked)}
                    />
                    اکانت قانونی
                  </label>
                </div>
                <MoreInfo>
                  یک بازی می‌تواند چند لیبل داشته باشد یا هیچ‌کدام.
                </MoreInfo>
              </div>

              {editingId ? (
                <GameStoreLinks gameId={editingId} />
              ) : (
                <div className="admin-field full">
                  <span>اتصال به فروشگاه و ظرفیت‌ها</span>
                  <MoreInfo>
                    <p>بازی و ظرفیت‌های ثبت‌شده به فروشگاه انتخابی وصل می‌شوند.</p>
                    <p>
                      حداقل یک ظرفیت با قیمت لازم است. فروشگاه‌های بیشتر را بعداً از «قیمت‌ها»
                      اضافه کنید.
                    </p>
                  </MoreInfo>
                  <div className="admin-form-grid">
                    <div className="admin-field">
                      <span>فروشگاه</span>
                      <Select
                        value={form.storeId || ''}
                        onChange={(e) => setField('storeId', e.target.value)}
                        required
                      >
                        <option value="" disabled>
                          انتخاب فروشگاه…
                        </option>
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {(s.nameFa || s.name) +
                              (s.storeKind === 'physical' || s.store_kind === 'physical'
                                ? ' · حضوری'
                                : ' · آنلاین')}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {[1, 2, 3].map((cap) => (
                      <div key={cap} className="admin-field">
                        <span>{CAP_SHORT[cap] || `ظرفیت ${cap}`}</span>
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={form[`capacity${cap}Price`] ?? ''}
                          onChange={(e) =>
                            setField(`capacity${cap}Price`, e.target.value)
                          }
                          placeholder="قیمت تومان"
                        />
                        <label
                          className="admin-check"
                          style={{ marginTop: '0.35rem' }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(form[`capacity${cap}InStock`])}
                            onChange={(e) =>
                              setField(`capacity${cap}InStock`, e.target.checked)
                            }
                          />
                          موجود
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-modal-actions">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                انصراف
              </button>
              <button type="submit" className="btn-accent" disabled={busy}>
                {busy
                  ? 'ذخیره...'
                  : editingId
                    ? 'ذخیره'
                    : 'ثبت و اتصال به فروشگاه'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
