import React from 'react'

/**
 * Logo mark: a solid staircase silhouette (the "next steps" you take)
 * rendered in an orange ascent-gradient, with a minimal human figure
 * mid-stride on the top step, arm reaching for a small star — the goal
 * just within reach. This same step-gradient shape is echoed elsewhere
 * in the UI (see .step-divider in theme.css) so the mark isn't just a
 * badge in the corner — it's the visual idea the whole app is built on.
 */

interface LogoProps {
  size?: number
  variant?: 'mark' | 'full'
  className?: string
}

export const Logo: React.FC<LogoProps> = ({ size = 40, variant = 'full', className }) => {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="NextStep AI logo"
    >
      <defs>
        <linearGradient id="stepGradient" x1="0" y1="100" x2="100" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8430D" />
          <stop offset="100%" stopColor="#FF8A3D" />
        </linearGradient>
      </defs>

      {/* Staircase silhouette, ascending left to right */}
      <path
        d="M0 100 V82 H18 V66 H36 V50 H54 V34 H72 V18 H100 V100 Z"
        fill="url(#stepGradient)"
      />

      {/* Figure climbing, standing on the top step, reaching upward */}
      <g stroke="#1F1B18" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* back leg, planted on top step */}
        <path d="M83 18 L79 30" />
        {/* front leg, stepping up */}
        <path d="M83 18 L90 27" />
        {/* torso */}
        <path d="M84 18 L82 8" />
        {/* reaching arm */}
        <path d="M83 10 L92 2" />
        {/* trailing arm */}
        <path d="M83 12 L76 16" />
      </g>
      <circle cx="85.5" cy="5.5" r="3.6" fill="#1F1B18" />

      {/* the goal */}
      <path
        d="M95 0 L96.4 3.1 L99.8 3.4 L97.2 5.6 L98 9 L95 7.1 L92 9 L92.8 5.6 L90.2 3.4 L93.6 3.1 Z"
        fill="#1F1B18"
      />
    </svg>
  )

  if (variant === 'mark') {
    return <div className={className}>{mark}</div>
  }

  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {mark}
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: size * 0.5,
          letterSpacing: '-0.01em',
          color: 'var(--color-text)',
        }}
      >
        NEXT<span style={{ color: 'var(--color-orange-500)' }}>STEP</span>
      </span>
    </div>
  )
}
