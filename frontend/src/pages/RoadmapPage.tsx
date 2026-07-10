import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

interface Resource {
  title: string
  platform: string
  type: string
}

interface Phase {
  phaseName: string
  weeks: string
  focusSkills: string[]
  milestones: string[]
  resources: Resource[]
}

interface Roadmap {
  hoursPerWeek: number
  totalDurationWeeks: number
  phases: Phase[]
  successMetrics: string[]
}

export const RoadmapPage: React.FC = () => {
  const [hoursPerWeek, setHoursPerWeek] = useState(10)
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchCurrentRoadmap()
  }, [])

  const fetchCurrentRoadmap = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.get<Roadmap>('/roadmap/current')
      setRoadmap(data)
    } catch (err: any) {
      if (err.response?.status !== 404) {
        setError('Could not load active roadmap.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (hoursPerWeek <= 0) {
      setError('Please enter a valid weekly study commitment.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.post<Roadmap>('/roadmap/generate', { hoursPerWeek })
      setRoadmap(data)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Something went wrong generating your study plan.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setRoadmap(null)
    setError(null)
  }

  return (
    <div>
      <div className="eyebrow">Study Coach</div>
      <h1 style={{ fontSize: 32, marginTop: 10 }}>Your Learning Roadmap</h1>
      <p style={{ marginTop: 8, maxWidth: 560 }}>
        The Roadmap Agent structures your skill gaps into a structured, week-by-week study schedule matched to your available hours.
      </p>

      <div className="step-divider">
        <span></span><span></span><span></span><span></span><span></span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <p>Loading your roadmap details…</p>
      ) : !roadmap ? (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ fontSize: 20, marginBottom: 16 }}>Set your commitment</h3>
          <form onSubmit={handleGenerate}>
            <div className="field">
              <label>Hours available per week</label>
              <input
                type="number"
                min={2}
                max={60}
                required
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value) || 0)}
              />
              <span className="field-hint">Be realistic — we'll tailor the milestones to your schedule.</span>
            </div>
            <button className="btn btn-primary btn-block" type="submit">
              Generate Study Plan
            </button>
          </form>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
            <div>
              <span style={{ fontWeight: 600 }}>Stated commitment: </span>
              <span className="data-number">{roadmap.hoursPerWeek} hours/week</span>
              <span style={{ margin: '0 12px', color: 'var(--color-border)' }}>|</span>
              <span style={{ fontWeight: 600 }}>Total Duration: </span>
              <span className="data-number">{roadmap.totalDurationWeeks} weeks</span>
            </div>
            <button className="btn btn-secondary" onClick={handleReset}>
              Adjust Hours
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingLeft: 12 }}>
            {roadmap.phases.map((phase, i) => (
              <div
                key={phase.phaseName}
                className="card"
                style={{
                  marginLeft: `${i * 40}px`,
                  borderLeft: '5px solid var(--color-orange-500)',
                  transition: 'transform 0.2s ease',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div className="eyebrow" style={{ color: 'var(--color-orange-600)' }}>
                      Step {i + 1} · {phase.weeks}
                    </div>
                    <h3 style={{ fontSize: 22, marginTop: 6 }}>{phase.phaseName}</h3>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--color-text)' }}>Focus Skills:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {phase.focusSkills.map((skill) => (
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
                </div>

                <div style={{ marginTop: 20 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--color-text)' }}>Milestone / Checkpoint:</div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {phase.milestones.map((m) => (
                      <li key={m} style={{ fontSize: 14, color: 'var(--color-text)', marginBottom: 4 }}>
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>

                {phase.resources.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--color-text)' }}>Recommended Resources:</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {phase.resources.map((res, rIdx) => (
                        <div
                          key={rIdx}
                          style={{
                            padding: '10px 14px',
                            background: '#faf6f3',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 13,
                          }}
                        >
                          <div>
                            <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{res.title}</span>
                            <span style={{ color: 'var(--color-text-muted)', fontSize: 11, marginLeft: 8 }}>
                              ({res.platform})
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: '#eee',
                              color: 'var(--color-text-muted)',
                            }}
                          >
                            {res.type}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {roadmap.successMetrics.length > 0 && (
            <div className="card" style={{ marginTop: 40, borderTop: '4px solid var(--color-success)' }}>
              <div className="eyebrow" style={{ color: 'var(--color-success)' }}>Verification Metrics</div>
              <h3 style={{ fontSize: 18, marginTop: 6, marginBottom: 12 }}>How to measure your progress</h3>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {roadmap.successMetrics.map((m) => (
                  <li key={m} style={{ fontSize: 14, color: 'var(--color-text)', marginBottom: 6 }}>
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
