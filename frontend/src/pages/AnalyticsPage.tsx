import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

interface TrendPoint {
  date: string
  score: number
}

interface AnalyticsData {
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
}

// Simple SVG Line Chart Component
const SimpleLineChart: React.FC<{ data: TrendPoint[]; title: string; color: string }> = ({ data, title, color }) => {
  if (data.length === 0) {
    return (
      <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', background: '#faf6f3', borderRadius: 8 }}>
        No historical scores logged yet.
      </div>
    )
  }

  const height = 140
  const width = 400
  const padding = 20

  const maxScore = 100
  const minScore = 0

  const points = data.map((pt, i) => {
    const x = padding + (i / Math.max(1, data.length - 1)) * (width - padding * 2)
    const y = height - padding - ((pt.score - minScore) / (maxScore - minScore)) * (height - padding * 2)
    return { x, y, score: pt.score, date: pt.date }
  })

  const pathD = points.length > 0 
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : ''

  return (
    <div className="card" style={{ flex: 1, minWidth: 320 }}>
      <div className="eyebrow">{title}</div>
      <div style={{ position: 'relative', marginTop: 16 }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
          {/* Y Axis gridlines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#f0e4dc" strokeWidth={1} strokeDasharray="4 4" />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#f0e4dc" strokeWidth={1} strokeDasharray="4 4" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#d0c4bc" strokeWidth={1.5} />

          {/* Line Path */}
          {points.length > 1 && (
            <path d={pathD} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          )}

          {/* Points circles */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r={5} fill="#fff" stroke={color} strokeWidth={2.5} />
              <text x={pt.x} y={pt.y - 10} textAnchor="middle" fontSize={11} fontWeight={600} fontFamily="var(--font-mono)" fill="var(--color-text)">
                {pt.score}%
              </text>
              <text x={pt.x} y={height - 4} textAnchor="middle" fontSize={9} fill="var(--color-text-muted)">
                {pt.date.substring(5)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    try {
      const res = await api.get<AnalyticsData>('/analytics/summary')
      setData(res.data)
    } catch {
      setError('Could not load analytics summary.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <p>Loading analytics data…</p>
  if (error || !data) return <div className="error-banner">{error || 'Failed to load.'}</div>

  const { applied, interviewing, offers, rejected } = data.applicationFunnel
  const totalApplications = applied + interviewing + offers + rejected

  return (
    <div>
      <div className="eyebrow">Metrics & Insights</div>
      <h1 style={{ fontSize: 32, marginTop: 10 }}>Performance Analytics</h1>
      <p style={{ marginTop: 8, maxWidth: 560 }}>
        A consolidated overview of your scores over time, skills masteries, and job application funnel.
      </p>

      <div className="step-divider">
        <span></span><span></span><span></span><span></span><span></span>
      </div>

      {/* Score trends */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginBottom: 32 }}>
        <SimpleLineChart data={data.atsScoreTrend} title="ATS Score History" color="var(--color-orange-500)" />
        <SimpleLineChart data={data.interviewScoreTrend} title="Mock Interview History" color="var(--color-success)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>
        {/* Application Funnel Chart */}
        <div className="card">
          <div className="eyebrow">Application Funnel</div>
          <h3 style={{ fontSize: 20, marginTop: 8, marginBottom: 20 }}>Funnel Stage Breakdown</h3>

          {totalApplications === 0 ? (
            <p style={{ color: 'var(--color-text-muted)' }}>No applications tracked yet. Log your progress under Applications.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Applied */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>1. Applied</span>
                  <span className="data-number">{applied}</span>
                </div>
                <div style={{ height: 24, background: 'var(--color-orange-50)', border: '1px solid var(--color-border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(applied / totalApplications) * 100}%`, background: 'var(--color-orange-500)' }} />
                </div>
              </div>

              {/* Interviewing */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>2. Interviewing</span>
                  <span className="data-number">{interviewing}</span>
                </div>
                <div style={{ height: 24, background: '#faf6f3', border: '1px solid var(--color-border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(interviewing / Math.max(1, totalApplications)) * 100}%`, background: '#FF8A3D' }} />
                </div>
              </div>

              {/* Offers */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>(Success) Offers</span>
                  <span className="data-number">{offers}</span>
                </div>
                <div style={{ height: 24, background: '#eefdec', border: '1px solid #c9ecbd', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(offers / Math.max(1, totalApplications)) * 100}%`, background: 'var(--color-success)' }} />
                </div>
              </div>

              {/* Rejected */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>Rejected</span>
                  <span className="data-number">{rejected}</span>
                </div>
                <div style={{ height: 24, background: '#fdeeea', border: '1px solid #f3c8ba', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(rejected / Math.max(1, totalApplications)) * 100}%`, background: 'var(--color-danger)' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Skills Inventory */}
        <div className="card">
          <div className="eyebrow">Skills Inventory</div>
          <h3 style={{ fontSize: 18, marginTop: 8, marginBottom: 16 }}>Skill Set Status</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-success)', marginBottom: 8 }}>✅ Mastered / Claimed:</div>
              {data.skillsMastered.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No skills mapped yet. Complete a resume analysis.</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {data.skillsMastered.map((skill) => (
                    <span
                      key={skill}
                      style={{
                        background: '#eefdec',
                        color: 'var(--color-success)',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-orange-600)', marginBottom: 8 }}>🪜 Skill Gaps (To Develop):</div>
              {data.skillsRemaining.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No skill gaps identified.</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {data.skillsRemaining.map((skill) => (
                    <span
                      key={skill}
                      style={{
                        background: 'var(--color-orange-50)',
                        color: 'var(--color-orange-600)',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
