import api from './axios'

export const authAPI = {
  register: (data)  => api.post('/auth/register', data),
  login:    (data)  => api.post('/auth/login', data),
  me:       ()      => api.get('/auth/me'),
  update:   (data)  => api.put('/auth/me', data),
}

export const reportsAPI = {
  upload:          (formData) => api.post('/reports/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list:            ()         => api.get('/reports'),
  get:             (id)       => api.get(`/reports/${id}`),
  summary:         (id)       => api.get(`/reports/${id}/summary`),
  trends:          (id)       => api.get(`/reports/${id}/trends`),
  doctorQuestions: (id)       => api.get(`/reports/${id}/doctor-questions`),
  delete:          (id)       => api.delete(`/reports/${id}`),
  chat:            (id, msg)  => api.post(`/reports/${id}/chat`, { message: msg }),
}

export const dashboardAPI = {
  get:   () => api.get('/dashboard'),
  admin: () => api.get('/dashboard/admin'),
}
