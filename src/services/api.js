import { get, post } from './http';

export const api = {
  getBanners() {
    return get('/banners/');
  },

  getTrendingGames() {
    return get('/games/trending/');
  },

  getGamesByConsole(consoleType) {
    return get('/games/', { console: consoleType || 'all' });
  },

  search(query) {
    return get('/games/search/', { q: query });
  },

  getGame(id, capacity) {
    const params = {};
    if (capacity != null) params.capacity = capacity;
    return get(`/games/${id}/`, params);
  },

  getStores() {
    return get('/stores/');
  },

  getCapacities() {
    return get('/capacities/');
  },

  getSyncMeta() {
    return get('/meta/sync/');
  },

  optimizeCart(items) {
    return post('/cart/optimize/', { items });
  },
};
