import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { useAuth } from '../../context/AuthContext'

export const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <header
      style={{
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-surface)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      <div
        className="container"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 72 }}
      >
        <Link to="/"><Logo size={34} /></Link>
        {isAuthenticated ? (
          <nav style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <Link to="/dashboard"       style={{ fontWeight: 600, fontSize: 14 }}>Dashboard</Link>
            <Link to="/career-explorer" style={{ fontWeight: 600, fontSize: 14 }}>Career Explorer</Link>
            <Link to="/resume-analyst"  style={{ fontWeight: 600, fontSize: 14 }}>Resume Analyst</Link>
            <Link to="/interview"       style={{ fontWeight: 600, fontSize: 14 }}>Mock Interview</Link>
            <span style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>{user?.name}</span>
            <button className="btn btn-secondary" onClick={() => { logout(); navigate('/') }}>
              Log out
            </button>
          </nav>
        ) : (
          <nav style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/login"    className="btn btn-secondary">Log in</Link>
            <Link to="/register" className="btn btn-primary">Get started</Link>
          </nav>
        )}
      </div>
    </header>
  )
}
