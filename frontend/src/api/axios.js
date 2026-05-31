import axios from 'axios'

// Use Vite proxy in dev (/api → http://localhost:8000)
// VITE_API_URL should be left empty in dev so we go through the proxy
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 60000,
})

// Attach token from localStorage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('healthlens_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('healthlens_token')
      localStorage.removeItem('healthlens_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
