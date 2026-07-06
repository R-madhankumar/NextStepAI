import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '../components/common/Logo'
import { useAuth } from '../context/AuthContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const RegisterPage: React.FC = () => {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')

  // Per-field inline errors
  const [nameErr, setNameErr]         = useState('')
  const [emailErr, setEmailErr]       = useState('')
  const [passwordErr, setPasswordErr] = useState('')
  const [formError, setFormError]     = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate     = useNavigate()

  const handleNameChange = (v: string) => {
    setName(v)
    if (nameErr) setNameErr('')
    if (formError) setFormError(null)
  }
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

  const validate = (): boolean => {
    let ok = true
    if (!name.trim()) {
      setNameErr('Enter your name.')
      ok = false
    }
    if (!email.trim()) {
      setEmailErr('Enter your email address.')
      ok = false
    } else if (!EMAIL_RE.test(email.trim())) {
      setEmailErr('Enter a valid email address (e.g. name@domain.com).')
      ok = false
    }
    if (!password) {
      setPasswordErr('Enter a password.')
      ok = false
    } else if (password.length < 8) {
      setPasswordErr('Password must be at least 8 characters.')
      ok = false
    }
    return ok
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!validate()) return

    setLoading(true)
    try {
      await register(name.trim(), email.trim(), password)
      navigate('/career-explorer')
    } catch (err: any) {
      const msg: string =
        err?.response?.data?.error || err?.message || 'Could not create your account. Please try again.'

      const lower = msg.toLowerCase()
      if (lower.includes('email') || lower.includes('already exists')) {
        setEmailErr(msg)
      } else if (lower.includes('password')) {
        setPasswordErr(msg)
      } else if (lower.includes('name')) {
        setNameErr(msg)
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
        <h2 style={{ fontSize: 22, textAlign: 'center' }}>Start your climb</h2>
        <p style={{ textAlign: 'center', marginTop: 6, marginBottom: 24 }}>
          Create your free account.
        </p>

        {formError && <div className="error-banner">{formError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Name */}
          <div className="field">
            <label>Name</label>
            <input
              autoComplete="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Your full name"
              style={fieldStyle(!!nameErr)}
            />
            {nameErr && (
              <span style={{ color: 'var(--color-danger, #dc2626)', fontSize: 12, marginTop: 4, display: 'block' }}>
                {nameErr}
              </span>
            )}
          </div>

          {/* Email */}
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

          {/* Password */}
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              placeholder="At least 8 characters"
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
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-orange-600)', fontWeight: 600 }}>
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
