/** Normalize site URL for Django URLField (adds https if missing). */
export function normalizeHttpUrl(raw) {
  const u = String(raw || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  return `https://${u.replace(/^\/+/, '')}`;
}

/**
 * Crawler adapter key + origin are always derived — admin never types them.
 * Online: crawlerKey = store id, originUrl = origin of site URL.
 * Physical: crawler off / empty key (telegram crawl is a separate menu).
 */
export function deriveStoreCrawlFields({
  storeId = '',
  storeKind = 'online',
  url = '',
} = {}) {
  const kind = storeKind || 'online';
  const site = normalizeHttpUrl(url);
  if (kind === 'physical') {
    return {
      crawlerEnabled: false,
      crawlerKey: '',
      originUrl: '',
      url: site,
    };
  }
  let originUrl = '';
  if (site) {
    try {
      originUrl = new URL(site).origin;
    } catch {
      originUrl = site;
    }
  }
  return {
    crawlerKey: String(storeId || '').trim(),
    originUrl,
    url: site,
  };
}
