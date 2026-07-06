import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '../components/common/Logo'
import { useAuth } from '../context/AuthContext'

// Simple RFC-5322 approximation — catches missing @ and no domain
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const LoginPage: React.FC = () => {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')

  // Per-field errors (shown inline under each input)
  const [emailErr, setEmailErr]       = useState('')
  const [passwordErr, setPasswordErr] = useState('')
  // Top-level error (server error, network failure, etc.)
  const [formError, setFormError]     = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  // Clear a field's error the moment the user starts typing
  const handleEmailChange = (v: string) => {
    setEmail(v)
    if (emailErr) setEmailErr('')
    if (formError) setFormError(null)
  }
  const handlePasswordChange = (v: string) => {
    setPassword(v)
    if (passwordErr) setPasswordErr('')
    if (formError) setFormError(null)
  }

  // Client-side validation — runs before the network call
  const validate = (): boolean => {
    let ok = true
    if (!email.trim()) {
      setEmailErr('Enter your email address.')
      ok = false
    } else if (!EMAIL_RE.test(email.trim())) {
      setEmailErr('Enter a valid email address (e.g. name@domain.com).')
      ok = false
    }
    if (!password) {
      setPasswordErr('Enter your password.')
      ok = false
    }
    return ok
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!validate()) return   // stop here — errors are shown inline

    setLoading(true)
    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (err: any) {
      // Map backend error messages to inline fields where possible
      const msg: string =
        err?.response?.data?.error || err?.message || 'Could not log in. Please try again.'

      const lower = msg.toLowerCase()
      if (lower.includes('email') || lower.includes('not found') || lower.includes('no account')) {
        setEmailErr(msg)
      } else if (
        lower.includes('password') ||
        lower.includes('incorrect') ||
        lower.includes('invalid')
      ) {
        // "Invalid email or password" — we show it under password (safe, doesn't confirm email exists)
        setPasswordErr('Incorrect email or password.')
      } else {
        setFormError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const fieldStyle = (hasErr: boolean): React.CSSProperties => ({
    outline: hasErr ? '2px solid var(--color-danger, #dc2626)' : undefined,
    borderColor: hasErr ? 'var(--color-danger, #dc2626)' : undefined,
  })

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div className="card" style={{ width: 400 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <Logo size={38} />
        </div>
        <h2 style={{ fontSize: 22, textAlign: 'center' }}>Welcome back</h2>
        <p style={{ textAlign: 'center', marginTop: 6, marginBottom: 24 }}>
          Log in to continue your climb.
        </p>

        {/* Top-level error (only for non-field errors) */}
        {formError && <div className="error-banner">{formError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Email field */}
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="name@example.com"
              style={fieldStyle(!!emailErr)}
            />
            {emailErr && (
              <span style={{ color: 'var(--color-danger, #dc2626)', fontSize: 12, marginTop: 4, display: 'block' }}>
                {emailErr}
              </span>
            )}
          </div>

          {/* Password field */}
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              placeholder="••••••••"
              style={fieldStyle(!!passwordErr)}
            />
            {passwordErr && (
              <span style={{ color: 'var(--color-danger, #dc2626)', fontSize: 12, marginTop: 4, display: 'block' }}>
                {passwordErr}
              </span>
            )}
          </div>

          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14 }}>
          New here?{' '}
          <Link to="/register" style={{ color: 'var(--color-orange-600)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
