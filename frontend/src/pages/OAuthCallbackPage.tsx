import React, { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * The backend's OAuth2LoginSuccessHandler redirects here with
 * ?token=<jwt> once Google confirms the user's identity. We don't get
 * name/email back in the URL (keeping it out of browser history/logs),
 * so we just store the token and let the app fetch profile info as needed.
 */
const decodeJwt = (token: string): { sub?: string; name?: string } | null => {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

export const OAuthCallbackPage: React.FC = () => {
  const [params] = useSearchParams()
  const { loginWithToken } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const token = params.get('token')
    if (token) {
      const claims = decodeJwt(token)
      const email = claims?.sub || ''
      const name = claims?.name || 'Google Explorer'
      loginWithToken(token, name, email)
      navigate('/career-explorer')
    } else {
      navigate('/login')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p>Signing you in…</p>
    </div>
  )
}
