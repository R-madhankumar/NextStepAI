import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { useAuth } from '../../context/AuthContext'

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const links = [
    { to: '/dashboard',       label: 'Dashboard',       icon: '📊' },
    { to: '/career-explorer', label: 'Career Explorer',  icon: '🧭' },
    { to: '/resume-analyst',  label: 'Resume Analyst',   icon: '📄' },
    { to: '/interview',       label: 'Mock Interview',   icon: '🗣️' },
    { to: '/roadmap',         label: 'Roadmap',          icon: '🪜' },
    { to: '/cover-letter',    label: 'Cover Letter',     icon: '✉️' },
  ]

  return (
    <aside
      style={{
        width: '260px',
        height: '100vh',
        background: 'var(--color-surface)',
        borderRight: '1.5px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        padding: '24px 16px',
        zIndex: 100,
      }}
    >
      <div style={{ padding: '0 8px', marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Logo size={34} variant="mark" />
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '18px', color: 'var(--color-text)' }}>
          NEXT<span style={{ color: 'var(--color-orange-500)' }}>STEP</span>
        </span>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '14px',
              fontWeight: 600,
              color: isActive ? 'var(--color-orange-600)' : 'var(--color-text-muted)',
              background: isActive ? 'var(--color-orange-50)' : 'transparent',
              transition: 'all 0.15s ease',
            })}
          >
            <span style={{ fontSize: '16px' }}>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div
        style={{
          borderTop: '1.5px solid var(--color-border)',
          paddingTop: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ padding: '0 8px' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text)' }}>{user?.name || 'Explorer'}</div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', wordBreak: 'break-all' }}>{user?.email}</div>
        </div>
        <button
          className="btn btn-secondary btn-block"
          style={{ padding: '8px 16px', fontSize: '13px' }}
          onClick={() => { logout(); navigate('/') }}
        >
          Log out
        </button>
      </div>
    </aside>
  )
}
