import axios from 'axios'

/**
 * Single shared axios instance.
 * JWT-attaching and 401-handling live here so every service module
 * (authService, careerService, resumeService, etc.) gets the same behaviour
 * by importing this instance instead of calling axios directly.
 *
 * baseURL always ends with /api — the fallback ensures this even if
 * VITE_API_BASE_URL is set to just http://localhost:8080 by mistake.
 */
const fallbackBase = import.meta.env.PROD 
  ? 'https://nextstepai-2a9b.onrender.com/api' 
  : 'http://localhost:8080/api'

const rawBase = import.meta.env.VITE_API_BASE_URL || fallbackBase

const baseURL = rawBase.endsWith('/api') 
  ? rawBase 
  : rawBase.replace(/\/?$/, '/api')
export const api = axios.create({ baseURL })

// Attach JWT from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nextstep_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Redirect to /login on 401 (expired or invalid token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('nextstep_token')
      localStorage.removeItem('nextstep_name')
      localStorage.removeItem('nextstep_email')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
