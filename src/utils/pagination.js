export function unwrapList(data) {
  if (Array.isArray(data)) {
    return {
      results: data,
      count: data.length,
      next: null,
      previous: null,
    };
  }
  if (data && typeof data === 'object') {
    const results = Array.isArray(data.results) ? data.results : [];
    return {
      results,
      count: typeof data.count === 'number' ? data.count : results.length,
      next: data.next ?? null,
      previous: data.previous ?? null,
    };
  }
  return { results: [], count: 0, next: null, previous: null };
}

export function totalPages(count, pageSize) {
  if (!pageSize || pageSize < 1) return 1;
  return Math.max(1, Math.ceil((count || 0) / pageSize));
}

export const ADMIN_PAGE_SIZE = 20;
