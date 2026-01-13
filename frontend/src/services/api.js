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
  update: (id, data) => api.put(`/ambulances/${id}`, data),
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
    if (options.radius) params.append('radius', options.radius);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get(`/proximity/hospital/${hospitalId}${query}`);
  },
  findTopNearestAmbulances: (hospitalId, limit = 3, status = null, radius = null) => {
    const params = new URLSearchParams();
    params.append('limit', limit);
    if (status) params.append('status', status);
    if (radius) params.append('radius', radius);
    return api.get(`/proximity/hospital/${hospitalId}/top?${params.toString()}`);
  },
  findAmbulancesInRadius: (hospitalId, radiusMeters = 5000, status = null) => {
    const params = new URLSearchParams();
    params.append('radius', radiusMeters);
    if (status) params.append('status', status);
    return api.get(`/proximity/hospital/${hospitalId}/radius?${params.toString()}`);
  },
  getProximityMatrix: () => api.get('/proximity/matrix'),
  getCacheStats: () => api.get('/proximity/cache/stats'),
  invalidateCache: () => api.post('/proximity/cache/invalidate'),
};

// Dispatch API
export const dispatchApi = {
  create: (hospitalId, ambulanceId, notes = null) =>
    api.post('/dispatches', { hospitalId, ambulanceId, notes }),
  getAll: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.hospitalId) params.append('hospitalId', filters.hospitalId);
    if (filters.ambulanceId) params.append('ambulanceId', filters.ambulanceId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get(`/dispatches${query}`);
  },
  getActive: () => api.get('/dispatches/active'),
  getStatistics: (hours = 24) => api.get(`/dispatches/statistics?hours=${hours}`),
  getHospitalStats: (hospitalId) => api.get(`/dispatches/hospital/${hospitalId}/stats`),
  complete: (dispatchId) => api.put(`/dispatches/${dispatchId}/complete`),
  cancel: (dispatchId) => api.put(`/dispatches/${dispatchId}/cancel`),
};

// Metrics API
export const metricsApi = {
  getSummary: (hours = 1) => api.get(`/metrics/summary?hours=${hours}`),
  getByEndpoint: (hours = 1) => api.get(`/metrics/endpoints?hours=${hours}`),
  getTimeSeries: (intervalMinutes = 5, hours = 1) =>
    api.get(`/metrics/timeseries?interval=${intervalMinutes}&hours=${hours}`),
  cleanOld: (days = 7) => api.delete(`/metrics/clean?days=${days}`),
};

// Health API
export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
