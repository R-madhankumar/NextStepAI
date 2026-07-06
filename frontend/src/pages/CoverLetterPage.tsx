import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

interface Resume {
  id: string
  fileName: string
  targetRole: string
  uploadedAt: number
}

interface CoverLetterResult {
  coverLetterText: string
  keyPointsHighlighted: string[]
}

export const CoverLetterPage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [selectedResumeId, setSelectedResumeId] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [jobDescription, setJobDescription] = useState('')

  const [loading, setLoading] = useState(false)
  const [loadingResumes, setLoadingResumes] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CoverLetterResult | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchResumes()
  }, [])

  const fetchResumes = async () => {
    try {
      const { data } = await api.get<Resume[]>('/resume/list')
      setResumes(data)
      if (data.length > 0) {
        setSelectedResumeId(data[0].id)
      }
    } catch {
      setError('Could not load your resumes.')
    } finally {
      setLoadingResumes(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    setResult(null)
    setCopied(false)

    try {
      const { data } = await api.post<CoverLetterResult>('/cover-letter/generate', {
        jobTitle,
        companyName,
        jobDescription,
        resumeId: selectedResumeId,
      })
      setResult(data)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Something went wrong generating your cover letter.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result.coverLetterText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div>
      <div className="eyebrow">Application Helper</div>
      <h1 style={{ fontSize: 32, marginTop: 10 }}>Cover Letter Generator</h1>
      <p style={{ marginTop: 8, maxWidth: 560 }}>
        Agent 4 writes professional, customized cover letters tailored directly to a target job description and your resume.
      </p>

      <div className="step-divider">
        <span></span><span></span><span></span><span></span><span></span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loadingResumes ? (
        <p>Loading your resumes…</p>
      ) : resumes.length === 0 ? (
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 8 }}>No Resumes Found</h3>
          <p style={{ marginBottom: 16 }}>
            You need to upload at least one resume to tailor a cover letter.
          </p>
          <a href="/resume-analyst" className="btn btn-primary">
            Go to Resume Analyst
          </a>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: 32 }}>
          <form onSubmit={handleSubmit} className="card">
            <h3 style={{ fontSize: 20, marginBottom: 20 }}>Job Details</h3>

            <div className="field">
              <label>Select Resume to Base On</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1.5px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  fontSize: 15,
                  color: 'var(--color-text)',
                  outline: 'none',
                }}
              >
                {resumes.map((res) => (
                  <option key={res.id} value={res.id}>
                    {res.fileName} ({res.targetRole})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Job Title</label>
              <input
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Full Stack Engineer"
              />
            </div>

            <div className="field">
              <label>Company Name</label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Corporation"
              />
            </div>

            <div className="field">
              <label>Job Description</label>
              <textarea
                required
                rows={6}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the target job description details here..."
              />
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? 'Writing your cover letter…' : 'Generate Cover Letter'}
            </button>
          </form>

          {result && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="eyebrow">Generated Letter</div>
                  <button className="btn btn-secondary" onClick={handleCopy} style={{ padding: '6px 12px', fontSize: 13 }}>
                    {copied ? '✅ Copied' : '📋 Copy Letter'}
                  </button>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    padding: 20,
                    background: '#fcfaf7',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    whiteSpace: 'pre-wrap',
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: 'var(--color-text)',
                    maxHeight: 400,
                    overflowY: 'auto',
                  }}
                >
                  {result.coverLetterText}
                </div>
              </div>

              {result.keyPointsHighlighted.length > 0 && (
                <div>
                  <div className="eyebrow" style={{ color: 'var(--color-success)' }}>Highlighted Strengths</div>
                  <ul style={{ marginTop: 10, paddingLeft: 18 }}>
                    {result.keyPointsHighlighted.map((point) => (
                      <li key={point} style={{ fontSize: 13, marginBottom: 4, color: 'var(--color-text-muted)' }}>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
