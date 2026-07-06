import React, { createContext, useContext, useState, useCallback } from 'react'
import { authService } from '../services/authService'

interface AuthUser {
  name: string
  email: string
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  loginWithToken: (token: string, name: string, email: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const name = localStorage.getItem('nextstep_name')
    const email = localStorage.getItem('nextstep_email')
    return name && email ? { name, email } : null
  })

  const persist = (token: string, name: string, email: string) => {
    localStorage.setItem('nextstep_token', token)
    localStorage.setItem('nextstep_name', name)
    localStorage.setItem('nextstep_email', email)
    setUser({ name, email })
  }

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password)
    persist(res.token, res.name, res.email)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await authService.register(name, email, password)
    persist(res.token, res.name, res.email)
  }, [])

  // Used by the OAuth callback page after Google login redirects back
  // with a token in the URL (see OAuth2LoginSuccessHandler on the backend).
  const loginWithToken = useCallback((token: string, name: string, email: string) => {
    persist(token, name, email)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('nextstep_token')
    localStorage.removeItem('nextstep_name')
    localStorage.removeItem('nextstep_email')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, register, loginWithToken, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
