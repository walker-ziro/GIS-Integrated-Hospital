import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Hospital API
export const hospitalApi = {
  getAll: () => api.get('/hospitals'),
  getById: (id) => api.get(`/hospitals/${id}`),
  create: (data) => api.post('/hospitals', data),
  update: (id, data) => api.put(`/hospitals/${id}`, data),
  delete: (id) => api.delete(`/hospitals/${id}`),
};

// Ambulance API
export const ambulanceApi = {
  getAll: () => api.get('/ambulances'),
  getById: (id) => api.get(`/ambulances/${id}`),
  create: (data) => api.post('/ambulances', data),
  updatePosition: (id, longitude, latitude) =>
    api.put(`/ambulances/${id}/position`, { longitude, latitude }),
  updateStatus: (id, status) =>
    api.put(`/ambulances/${id}/status`, { status }),
  simulateMovement: () => api.post('/ambulances/simulate'),
  delete: (id) => api.delete(`/ambulances/${id}`),
};

// Proximity API
export const proximityApi = {
  findNearestAmbulance: (hospitalId, options = {}) => {
    const params = new URLSearchParams();
    if (options.cache === false) params.append('cache', 'false');
    if (options.status) params.append('status', options.status);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get(`/proximity/hospital/${hospitalId}${query}`);
  },
  findAmbulancesInRadius: (hospitalId, radiusMeters = 5000) =>
    api.get(`/proximity/hospital/${hospitalId}/radius?radius=${radiusMeters}`),
  getProximityMatrix: () => api.get('/proximity/matrix'),
  getCacheStats: () => api.get('/proximity/cache/stats'),
  invalidateCache: () => api.post('/proximity/cache/invalidate'),
};

// Health API
export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
