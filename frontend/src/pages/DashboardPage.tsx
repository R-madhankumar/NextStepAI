import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

interface TrendPoint {
  date: string
  score: number
}

interface AnalyticsSummary {
  interviewScoreTrend: TrendPoint[]
  atsScoreTrend: TrendPoint[]
  skillsMastered: string[]
  skillsRemaining: string[]
  applicationFunnel: {
    applied: number
    interviewing: number
    offers: number
    rejected: number
  }
  nextMilestone: string
}

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<AnalyticsSummary>('/analytics/summary')
      .then((res) => setSummary(res.data))
      .catch(() => setError('Could not load your summary data.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <p>Loading your progress details…</p>
  }

  if (error || !summary) {
    return <div className="error-banner">{error || 'Failed to load.'}</div>
  }

  const latestAtsScore = summary.atsScoreTrend.length > 0 
    ? summary.atsScoreTrend[summary.atsScoreTrend.length - 1].score 
    : null
  
  const latestInterviewScore = summary.interviewScoreTrend.length > 0
    ? summary.interviewScoreTrend[summary.interviewScoreTrend.length - 1].score
    : null

  const activeRoadmap = !summary.nextMilestone.startsWith('No active roadmap')
  const roadmapProgress = activeRoadmap ? '50%' : '0%'

  const { applied, interviewing } = summary.applicationFunnel
  const applicationsInFlight = applied + interviewing

  // Sparkline Chart logic (simple visual SVG path for interview trends)
  const renderSparkline = () => {
    const trend = summary.interviewScoreTrend
    if (trend.length === 0) {
      return <div style={{ fontSize: 13, color: 'var(--color-text-muted)', height: 80, display: 'flex', alignItems: 'center' }}>No interview scores logged yet. Complete a mock interview.</div>
    }

    const height = 80
    const width = 300
    const padding = 10
    const points = trend.map((pt, i) => {
      const x = padding + (i / Math.max(1, trend.length - 1)) * (width - padding * 2)
      const y = height - padding - (pt.score / 100) * (height - padding * 2)
      return { x, y }
    })

    const pathD = points.length > 0 
      ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
      : ''

    return (
      <div style={{ marginTop: 12 }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#f0e4dc" strokeWidth={1} />
          {points.length > 1 && (
            <path d={pathD} fill="none" stroke="var(--color-orange-500)" strokeWidth={2.5} strokeLinecap="round" />
          )}
          {points.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r={3.5} fill="#fff" stroke="var(--color-orange-500)" strokeWidth={2} />
          ))}
        </svg>
      </div>
    )
  }

  return (
    <div>
      <div className="eyebrow">Overview</div>
      <h1 style={{ fontSize: 32, marginTop: 10 }}>Control Center</h1>
      <p style={{ marginTop: 8 }}>Here is a live summary of your career progression stats.</p>

      <div className="step-divider">
        <span></span><span></span><span></span><span></span><span></span>
      </div>

      {/* 4 Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
        {/* Card 1: ATS score */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow">Latest ATS Score</div>
          <div className="data-number" style={{ fontSize: 36, color: 'var(--color-orange-500)', margin: '10px 0' }}>
            {latestAtsScore !== null ? `${latestAtsScore}%` : '—'}
          </div>
          <Link to="/resume-analyst" style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
            Scan Resume
          </Link>
        </div>

        {/* Card 2: Interview score */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow">Latest Interview Score</div>
          <div className="data-number" style={{ fontSize: 36, color: 'var(--color-success)', margin: '10px 0' }}>
            {latestInterviewScore !== null ? `${latestInterviewScore}%` : '—'}
          </div>
          <Link to="/interview" style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
            Start Interview
          </Link>
        </div>

        {/* Card 3: Roadmap Progress */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow">Roadmap Progress</div>
          <div className="data-number" style={{ fontSize: 36, color: 'var(--color-text)', margin: '10px 0' }}>
            {roadmapProgress}
          </div>
          <Link to="/roadmap" style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
            View Roadmap
          </Link>
        </div>

        {/* Card 4: Applications in flight */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow">Active Applications</div>
          <div className="data-number" style={{ fontSize: 36, color: 'var(--color-orange-600)', margin: '10px 0' }}>
            {applicationsInFlight}
          </div>
          <Link to="/applications" style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
            Track Boards
          </Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>
        {/* Interview Trend chart card */}
        <div className="card">
          <div className="eyebrow">Interview Score Trend</div>
          <h3 style={{ fontSize: 20, marginTop: 8, marginBottom: 12 }}>Mock Interview Evolution</h3>
          {renderSparkline()}
        </div>

        {/* Next Step / Milestone card */}
        <div className="card" style={{ borderLeft: '4px solid var(--color-orange-500)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="eyebrow">Your Next Step</div>
          <h3 style={{ fontSize: 18, margin: 0 }}>{activeRoadmap ? 'Active Milestone' : 'Build Your Roadmap'}</h3>
          <p style={{ margin: 0, color: 'var(--color-text)', fontSize: 14 }}>
            {summary.nextMilestone}
          </p>
          {activeRoadmap ? (
            <Link to="/roadmap" className="btn btn-secondary" style={{ marginTop: 12, alignSelf: 'flex-start', padding: '8px 16px', fontSize: 13 }}>
              Go to Study Plan
            </Link>
          ) : (
            <Link to="/roadmap" className="btn btn-primary" style={{ marginTop: 12, alignSelf: 'flex-start', padding: '8px 16px', fontSize: 13 }}>
              Configure Roadmap
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
