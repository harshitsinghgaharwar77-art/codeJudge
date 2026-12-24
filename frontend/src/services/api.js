import axios from 'axios';

export const TOKEN_KEY = 'codejudge_token';
export const ROLE_KEY = 'codejudge_role';
export const USER_KEY = 'codejudge_user';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Extract readable error message from Axios error
export const getApiError = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// -------- User Auth & Profile --------
export const userAuthApi = {
  getGoogleLoginUrl: () => '/api/user/auth/google',
  googleCallback: (code) =>
    api.get('/user/auth/google/callback', { params: { code } }),
  getProfile: () => api.get('/user/profile'),
  getSolvedQuestions: () => api.get('/user/profile/solved'),
};

// -------- Admin Auth & Profile --------
export const adminAuthApi = {
  getGoogleLoginUrl: () => '/api/admin/auth/google',
  googleCallback: (code) =>
    api.get('/admin/auth/google/callback', { params: { code } }),
  getProfile: () => api.get('/admin/profile'),
  updateProfile: (payload) => api.put('/admin/profile', payload),
};

// -------- Questions --------
export const questionsApi = {
  getAll: () => api.get('/user/questions'),
  getById: (id) => api.get(`/user/questions/${id}`),
  adminGetAll: () => api.get('/admin/question'),
  adminCreate: (formData) =>
    api.post('/admin/question', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  adminDelete: (id) => api.delete(`/admin/question/${id}`),
};

// -------- Contests --------
export const contestsApi = {
  getAll: () => api.get('/user/contest'),
  getActive: () => api.get('/user/contest/active'),
  getActiveById: (id) => api.get(`/user/contest/${id}/active`),
  join: (id) => api.post(`/user/contest/${id}/join`),
  getLeaderboard: (id) => api.get(`/user/contest/${id}/leaderboard`),
  adminGetAll: () => api.get('/admin/contest'),
  adminGetById: (id) => api.get(`/admin/contest/${id}`),
  adminCreate: (payload) => api.post('/admin/contest', payload),
  adminUpdate: (id, payload) => api.put(`/admin/contest/${id}`, payload),
  adminAddQuestion: (contestId, questionId) =>
    api.post(`/admin/contest/${contestId}/questions`, { questionId }),
};

// -------- Submissions --------
export const submissionsApi = {
  submit: (payload) => api.post('/user/submission', payload),
  getAll: () => api.get('/user/submission'),
  getById: (id) => api.get(`/user/submission/${id}`),
  quickSubmit: (payload) => api.post('/submit', payload),
  quickStatus: (id) => api.get(`/status/${id}`),
};

export default api;
