import React, { useState } from 'react'
import { careerService } from '../services/careerService'
import { CareerRecommendationResult } from '../types'

function toList(value: string): string[] {
  return value.split(',').map((s) => s.trim()).filter(Boolean)
}

const INITIAL_VISIBLE = 5

export const CareerExplorerPage: React.FC = () => {
  const [education, setEducation]   = useState('')
  const [skills, setSkills]         = useState('')
  const [experience, setExperience] = useState('')
  const [interests, setInterests]   = useState('')
  const [values, setValues]         = useState('')

  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [result, setResult]       = useState<CareerRecommendationResult | null>(null)
  const [showAll, setShowAll]     = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    setResult(null)
    setShowAll(false)

    try {
      await careerService.saveProfile({
        education,
        skills: toList(skills),
        experience,
        interests: toList(interests),
        values: toList(values),
      })

      const rec = await careerService.getRecommendations()
      const parsed: CareerRecommendationResult = JSON.parse(rec.recommendationJson)

      // Sort recommendations by matchScore descending — guarantee order regardless of LLM
      parsed.recommendations = [...parsed.recommendations].sort(
        (a, b) => b.matchScore - a.matchScore
      )
      setResult(parsed)
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
        'Could not generate your career matches. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Which recommendations to show: always show top 5, "Show More" reveals the rest
  const visibleRecs = result
    ? showAll
      ? result.recommendations
      : result.recommendations.slice(0, INITIAL_VISIBLE)
    : []

  const hiddenCount = result
    ? result.recommendations.length - INITIAL_VISIBLE
    : 0

  return (
    <div>
      <div className="container" style={{ paddingTop: 48, paddingBottom: 100 }}>
        <div className="eyebrow">Career Explorer</div>
        <h1 style={{ fontSize: 32, marginTop: 10 }}>Tell us about yourself.</h1>
        <p style={{ marginTop: 8, maxWidth: 560 }}>
          Agent 1 analyzes your real profile and returns up to 8 scored career
          matches — each one specifically reasoned against what you entered.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: result ? '420px 1fr' : '1fr',
            gap: 32,
            marginTop: 32,
          }}
        >
          {/* ── Profile form ─────────────────────────────────────────── */}
          <form onSubmit={handleSubmit} className="card">
            {error && <div className="error-banner">{error}</div>}

            <div className="field">
              <label>Education</label>
              <input
                required
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="e.g. B.Tech in Computer Science"
              />
            </div>

            <div className="field">
              <label>Skills</label>
              <input
                required
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Java, Python, React, SQL"
              />
              <span className="field-hint">Comma-separated</span>
            </div>

            <div className="field">
              <label>Experience</label>
              <textarea
                required
                rows={3}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 2 internships, 1 personal project building a chat app"
              />
            </div>

            <div className="field">
              <label>Interests</label>
              <input
                required
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="Building things, problem-solving, collaboration"
              />
              <span className="field-hint">Comma-separated</span>
            </div>

            <div className="field">
              <label>Values</label>
              <input
                required
                value={values}
                onChange={(e) => setValues(e.target.value)}
                placeholder="Work-life balance, innovation, learning"
              />
              <span className="field-hint">Comma-separated</span>
            </div>

            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Analyzing your profile…' : 'Get my career matches'}
            </button>
          </form>

          {/* ── Results panel ────────────────────────────────────────── */}
          {result && (
            <div>
              {/* Transferable skills summary — generated from THIS profile */}
              <div
                className="card"
                style={{ marginBottom: 20, borderLeft: '4px solid var(--color-success)' }}
              >
                <div className="eyebrow">Your transferable strengths</div>
                <p style={{ marginTop: 6, color: 'var(--color-text)', lineHeight: 1.6 }}>
                  {result.transferableSkillsSummary}
                </p>
              </div>

              {/* Top matches */}
              {visibleRecs.map((rec, i) => (
                <div
                  key={`${rec.title}-${i}`}
                  className="card"
                  style={{
                    marginBottom: 16,
                    borderLeft: '4px solid var(--color-orange-500)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div className="eyebrow">#{i + 1} match</div>
                      <h3 style={{ fontSize: 20, marginTop: 6 }}>{rec.title}</h3>
                    </div>
                    <div
                      className="data-number"
                      style={{ fontSize: 24, color: 'var(--color-orange-600)' }}
                    >
                      {rec.matchScore}%
                    </div>
                  </div>

                  {/* reasoning always references user's actual input */}
                  <p style={{ marginTop: 10 }}>{rec.reasoning}</p>

                  {/* Skills to develop */}
                  <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {rec.topSkillsToDevelop.map((skill) => (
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

                  <div style={{ marginTop: 14, fontSize: 13, color: 'var(--color-text-muted)' }}>
                    <span className="data-number">{rec.estimatedSalaryRange}</span>
                    {' · '}Search: {rec.sampleJobTitlesToSearch.join(', ')}
                  </div>
                </div>
              ))}

              {/* Show More button — no new API call, just reveals already-fetched data */}
              {!showAll && hiddenCount > 0 && (
                <button
                  className="btn btn-secondary btn-block"
                  onClick={() => setShowAll(true)}
                  style={{ marginBottom: 20 }}
                >
                  Show {hiddenCount} more match{hiddenCount !== 1 ? 'es' : ''}
                </button>
              )}

              {/* Alternative paths — only shown if LLM generated them for this profile */}
              {result.alternativePaths && result.alternativePaths.length > 0 && (
                <div className="card">
                  <div className="eyebrow">Alternative paths worth exploring</div>
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    Based on your specific profile.
                  </p>
                  <ul style={{ marginTop: 10, paddingLeft: 18 }}>
                    {result.alternativePaths.map((p, i) => (
                      <li key={i} style={{ marginBottom: 6 }}>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
