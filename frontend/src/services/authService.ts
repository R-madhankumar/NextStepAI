import { api } from './api'
import { AuthResponse } from '../types'

// Backend root (without /api) — used for redirect-based flows like Google OAuth
const BACKEND_ROOT =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/api$/, '') || 'http://localhost:8080'

export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', { name, email, password })
    return data
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password })
    return data
  },

  /**
   * Returns the URL to navigate to for Google login.
   *
   * In development this hits the mock endpoint on the backend
   * (GET /api/auth/google) which creates a test user and redirects back
   * to /oauth-callback?token=<jwt>.
   *
   * To use real Google OAuth in production, replace this URL with
   * `${BACKEND_ROOT}/oauth2/authorization/google` and configure
   * GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET in your .env.
   */
  googleLoginUrl(): string {
    return `${BACKEND_ROOT}/api/auth/google`
  },
}
