import { get, post, postForm, postFormWithProgress, put, patch, del, setToken } from './http';

export const VOICE_CHUNK_BYTES = 3 * 1024 * 1024;

export const adminApi = {
  login(username, password) {
    return post('/manage/auth/login/', { username, password }).then((data) => {
      setToken();
      return data;
    });
  },

  logout() {
    return post('/manage/auth/logout/', {})
      .catch(() => null)
      .finally(() => setToken());
  },

  me() {
    return get('/manage/auth/me/');
  },

  stats() {
    return get('/manage/stats/');
  },

  clicksSummary(params) {
    return get('/manage/clicks/summary/', params);
  },

  analyticsSummary(params) {
    return get('/manage/analytics/summary/', params);
  },
  analyticsExcludeIp() {
    return post('/manage/analytics/exclude-ip/', {});
  },

  /** Upload image or voice from laptop → returns { url, path, folder, name } */
  uploadMedia(file, folder = 'covers', { onProgress } = {}) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    if (typeof onProgress === 'function') {
      return postFormWithProgress('/manage/media/upload/', fd, { onProgress });
    }
    return postForm('/manage/media/upload/', fd);
  },

  /** Voice/ZIP: small files one-shot; large files as 3MB chunks past the Vercel cap. */
  async uploadVoice(file, folder = 'voice', { onProgress } = {}) {
    const report = (pct) => {
      if (typeof onProgress === 'function') onProgress(Math.max(0, Math.min(100, Math.round(pct))));
    };
    if (!file || file.size <= VOICE_CHUNK_BYTES) {
      return this.uploadMedia(file, folder, { onProgress });
    }
    const init = await post('/manage/media/upload/init/', {
      folder,
      name: file.name,
      size: file.size,
      contentType: file.type || '',
    });
    const chunkSize = Number(init.chunkSize || VOICE_CHUNK_BYTES);
    const total = Math.max(1, Math.ceil(file.size / chunkSize));
    for (let i = 0; i < total; i += 1) {
      const blob = file.slice(i * chunkSize, Math.min(file.size, (i + 1) * chunkSize));
      const fd = new FormData();
      fd.append('uploadId', init.uploadId);
      fd.append('index', String(i));
      fd.append('file', blob, file.name);
      await postFormWithProgress('/manage/media/upload/chunk/', fd, {
        timeoutMs: 120000,
        onProgress: (pct) => report(((i + pct / 100) / total) * 95),
      });
    }
    report(96);
    const result = await post('/manage/media/upload/complete/', {
      uploadId: init.uploadId,
    });
    report(100);
    return result;
  },

  // Games
  listGames(params) {
    return get('/manage/games/', params);
  },
  getGame(id) {
    return get(`/manage/games/${id}/`);
  },
  createGame(payload) {
    return post('/manage/games/', payload);
  },
  updateGame(id, payload) {
    return patch(`/manage/games/${id}/`, payload);
  },
  deleteGame(id) {
    return del(`/manage/games/${id}/`);
  },

  // Stores
  listStores(params) {
    return get('/manage/stores/', params);
  },
  getStore(id) {
    return get(`/manage/stores/${id}/`);
  },
  createStore(payload) {
    return post('/manage/stores/', payload);
  },
  updateStore(id, payload) {
    return patch(`/manage/stores/${id}/`, payload);
  },
  deleteStore(id) {
    return del(`/manage/stores/${id}/`);
  },
  getAffiliateAgreement(id, params) {
    return get(`/manage/stores/${id}/affiliate-agreement/`, params);
  },

  // Partnership requests
  listPartnerships(params) {
    return get('/manage/partnerships/', params);
  },
  updatePartnership(id, payload) {
    return patch(`/manage/partnerships/${id}/`, payload);
  },
  activatePartnership(id, payload) {
    return post(`/manage/partnerships/${id}/activate/`, payload || {});
  },

  getPartnerAccess(storeId) {
    return get(`/manage/stores/${storeId}/partner-access/`);
  },
  createPartnerAccess(storeId, payload) {
    return post(`/manage/stores/${storeId}/partner-access/`, payload || {});
  },
  disablePartnerAccess(storeId) {
    return post(`/manage/stores/${storeId}/partner-access/disable/`, {});
  },
  listPartnerImports(params) {
    return get('/manage/partner-imports/', params);
  },
  getPartnerImport(id) {
    return get(`/manage/partner-imports/${id}/`);
  },
  approvePartnerImport(id, payload) {
    return post(`/manage/partner-imports/${id}/approve/`, payload || {});
  },
  rejectPartnerImport(id, payload) {
    return post(`/manage/partner-imports/${id}/reject/`, payload || {});
  },

  // Sponsor ads (homepage banners)
  listSponsorAds(params) {
    return get('/manage/sponsor-ads/', params);
  },
  createSponsorAd(payload) {
    return post('/manage/sponsor-ads/', payload);
  },
  updateSponsorAd(id, payload) {
    return patch(`/manage/sponsor-ads/${id}/`, payload);
  },
  deleteSponsorAd(id) {
    return del(`/manage/sponsor-ads/${id}/`);
  },
  toggleSponsorAd(id) {
    return post(`/manage/sponsor-ads/${id}/toggle_active/`, {});
  },
  listPartnerAdRequests(params) {
    return get('/manage/partner-ad-requests/', params);
  },
  approvePartnerAdRequest(id) {
    return post(`/manage/partner-ad-requests/${id}/approve/`, {});
  },
  rejectPartnerAdRequest(id, payload) {
    return post(`/manage/partner-ad-requests/${id}/reject/`, payload || {});
  },
  removePartnerAdRequest(id) {
    return post(`/manage/partner-ad-requests/${id}/remove/`, {});
  },

  // Reviews
  listReviews(params) {
    return get('/manage/reviews/', params);
  },
  createReview(payload) {
    return post('/manage/reviews/', payload);
  },
  updateReview(id, payload) {
    return put(`/manage/reviews/${id}/`, payload);
  },
  deleteReview(id) {
    return del(`/manage/reviews/${id}/`);
  },
  listReviewVotes(params) {
    return get('/manage/review-votes/', params);
  },
  deleteReviewVote(id) {
    return del(`/manage/review-votes/${id}/`);
  },

  // Offers (inventory)
  listOffers(params) {
    return get('/manage/offers/', params);
  },
  createOffer(payload) {
    return post('/manage/offers/', payload);
  },
  updateOffer(id, payload) {
    return patch(`/manage/offers/${id}/`, payload);
  },
  deleteOffer(id) {
    return del(`/manage/offers/${id}/`);
  },

  syncOffers(payload) {
    return post('/manage/sync/offers/', payload || {});
  },
  syncOffersStatus(params) {
    return get('/manage/sync/offers/', params);
  },

  listCapacities() {
    return get('/capacities/');
  },

  // Trusted sites + blog crawl
  listTrustedSites(params) {
    return get('/manage/trusted-sites/', params);
  },
  createTrustedSite(payload) {
    return post('/manage/trusted-sites/', payload);
  },
  updateTrustedSite(id, payload) {
    return patch(`/manage/trusted-sites/${id}/`, payload);
  },
  deleteTrustedSite(id) {
    return del(`/manage/trusted-sites/${id}/`);
  },

  // Telegram shop channels → physical games
  listTelegramChannels(params) {
    return get('/manage/telegram-channels/', params);
  },
  createTelegramChannel(payload) {
    return post('/manage/telegram-channels/', payload);
  },
  updateTelegramChannel(id, payload) {
    return patch(`/manage/telegram-channels/${id}/`, payload);
  },
  deleteTelegramChannel(id) {
    return del(`/manage/telegram-channels/${id}/`);
  },
  syncTelegramChannel(id, payload) {
    return post(`/manage/telegram-channels/${id}/sync/`, payload || {});
  },
  syncAllTelegramChannels(payload) {
    return post('/manage/telegram-channels/sync-all/', payload || {});
  },

  listBlogPosts(params) {
    return get('/manage/blog-posts/', params);
  },
  getBlogPost(slug) {
    return get(`/manage/blog-posts/${slug}/`);
  },
  createBlogPost(payload) {
    return post('/manage/blog-posts/', payload);
  },
  updateBlogPost(slug, payload) {
    return patch(`/manage/blog-posts/${slug}/`, payload);
  },
  deleteBlogPost(slug) {
    return del(`/manage/blog-posts/${slug}/`);
  },
  crawlBlog(payload) {
    return post('/manage/sync/blog/', payload || {});
  },
  reformatBlog(payload) {
    return post('/manage/sync/blog/reformat/', payload || {});
  },
  draftBlogWriter(payload) {
    return post('/manage/blog-writer/draft/', payload || {});
  },
  publishBlogWriter(payload) {
    return post('/manage/blog-writer/publish/', payload || {});
  },

  listSupportCategories() {
    return get('/manage/support/categories/');
  },
  listSupportTickets(params) {
    return get('/manage/support/tickets/', params);
  },
  getSupportTicket(id) {
    return get(`/manage/support/tickets/${id}/`);
  },
  replySupportTicket(id, formData) {
    return postForm(`/manage/support/tickets/${id}/reply/`, formData);
  },
  closeSupportTicket(id) {
    return post(`/manage/support/tickets/${id}/close/`, {});
  },
  createSupportTicket(formData) {
    return postForm('/manage/support/tickets/', formData);
  },

  // End-users (registered customers)
  listUsers(params) {
    return get('/manage/users/', params);
  },
  refreshUserToken(id) {
    return post(`/manage/users/${id}/refresh-token/`, {});
  },
  setUserPassword(id, password) {
    return post(`/manage/users/${id}/set-password/`, { password });
  },

  // Games updated by crawler
  listSyncedGames(params) {
    return get('/manage/synced-games/', params);
  },

  // Public content pages
  getPage(key) {
    return get(`/manage/pages/${key}/`);
  },
  updatePage(key, payload) {
    return patch(`/manage/pages/${key}/`, payload);
  },
};
