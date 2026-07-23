import { get, post, put, patch, del, setToken, getToken } from './http';

export const adminApi = {
  login(username, password) {
    return post('/manage/auth/login/', { username, password }).then((data) => {
      setToken(data.token);
      return data;
    });
  },

  logout() {
    setToken(null);
  },

  me() {
    if (!getToken()) return Promise.reject(new Error('no token'));
    return get('/manage/auth/me/');
  },

  stats() {
    return get('/manage/stats/');
  },

  clicksSummary(params) {
    return get('/manage/clicks/summary/', params);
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
  createStore(payload) {
    return post('/manage/stores/', payload);
  },
  updateStore(id, payload) {
    return patch(`/manage/stores/${id}/`, payload);
  },
  deleteStore(id) {
    return del(`/manage/stores/${id}/`);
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

  listCapacities() {
    return get('/capacities/');
  },

  // End-users (registered customers)
  listUsers(params) {
    return get('/manage/users/', params);
  },
  refreshUserToken(id) {
    return post(`/manage/users/${id}/refresh-token/`, {});
  },

  // Games updated by crawler
  listSyncedGames(params) {
    return get('/manage/synced-games/', params);
  },
};
