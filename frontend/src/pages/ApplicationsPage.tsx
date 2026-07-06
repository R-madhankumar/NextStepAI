import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

interface Application {
  id: string
  companyName: string
  jobTitle: string
  status: string // APPLIED | INTERVIEWING | OFFER | REJECTED
  appliedDate: string
  notes: string
  rejectionStage: string
}

interface PostMortem {
  commonPattern: string
  suggestion: string
}

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([])
  const [companyName, setCompanyName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [status, setStatus] = useState('APPLIED')
  const [appliedDate, setAppliedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [rejectionStage, setRejectionStage] = useState('Resume Screen')

  const [postMortem, setPostMortem] = useState<PostMortem | null>(null)
  const [loadingApps, setLoadingApps] = useState(true)
  const [loadingPostMortem, setLoadingPostMortem] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchApplications()
    fetchPostMortem()
  }, [])

  const fetchApplications = async () => {
    try {
      const { data } = await api.get<Application[]>('/applications')
      setApplications(data)
    } catch {
      setError('Could not load applications.')
    } finally {
      setLoadingApps(false)
    }
  }

  const fetchPostMortem = async () => {
    setLoadingPostMortem(true)
    try {
      const { data } = await api.get<PostMortem>('/applications/post-mortem')
      setPostMortem(data)
    } catch {
      // Ignored
    } finally {
      setLoadingPostMortem(false)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const payload: any = {
        companyName,
        jobTitle,
        status,
        appliedDate,
        notes,
      }
      if (status === 'REJECTED') {
        payload.rejectionStage = rejectionStage
      }

      await api.post('/applications', payload)
      // Reset form
      setCompanyName('')
      setJobTitle('')
      setStatus('APPLIED')
      setNotes('')
      setRejectionStage('Resume Screen')
      // Refresh
      fetchApplications()
      fetchPostMortem()
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not log application.')
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const payload: any = { status: newStatus }
      if (newStatus === 'REJECTED') {
        payload.rejectionStage = 'Resume Screen' // default
      } else {
        payload.rejectionStage = null
      }
      await api.put(`/applications/${id}`, payload)
      fetchApplications()
      fetchPostMortem()
    } catch {
      setError('Could not update status.')
    }
  }

  const handleRejectionStageChange = async (id: string, stage: string) => {
    try {
      await api.put(`/applications/${id}`, { rejectionStage: stage })
      fetchApplications()
      fetchPostMortem()
    } catch {
      setError('Could not update rejection stage.')
    }
  }

  const handleNotesChange = async (id: string, text: string) => {
    try {
      await api.put(`/applications/${id}`, { notes: text })
      // Keep state in sync without full reload
      setApplications((apps) =>
        apps.map((a) => (a.id === id ? { ...a, notes: text } : a))
      )
    } catch {
      setError('Could not update notes.')
    }
  }

  return (
    <div>
      <div className="eyebrow">Job Search Tracker</div>
      <h1 style={{ fontSize: 32, marginTop: 10 }}>Application Log</h1>
      <p style={{ marginTop: 8, maxWidth: 560 }}>
        Track your applications and let the tracker agent analyze rejection stages to offer encouraging suggestions.
      </p>

      <div className="step-divider">
        <span></span><span></span><span></span><span></span><span></span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Post Mortem analysis card */}
      {postMortem && (
        <div className="card" style={{ marginBottom: 32, borderLeft: '4px solid var(--color-orange-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="eyebrow">Rejection Pattern Analyzer</div>
            <button className="btn btn-secondary" onClick={fetchPostMortem} disabled={loadingPostMortem} style={{ padding: '4px 10px', fontSize: 12 }}>
              {loadingPostMortem ? 'Analyzing…' : '🔄 Refresh Analysis'}
            </button>
          </div>
          <h3 style={{ fontSize: 18, marginTop: 8 }}>{postMortem.commonPattern}</h3>
          <p style={{ marginTop: 8, color: 'var(--color-text)' }}>
            💡 <span style={{ fontWeight: 600 }}>Coach suggestion:</span> {postMortem.suggestion}
          </p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 32, alignItems: 'start' }}>
        {/* Applications table */}
        <div className="card" style={{ overflowX: 'auto', padding: '24px 12px' }}>
          <h3 style={{ fontSize: 20, marginBottom: 16, paddingLeft: 12 }}>Tracker Board</h3>
          {loadingApps ? (
            <p style={{ paddingLeft: 12 }}>Loading tracker data…</p>
          ) : applications.length === 0 ? (
            <p style={{ paddingLeft: 12, color: 'var(--color-text-muted)' }}>No applications logged yet. Log your first application on the right!</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid var(--color-border)', color: 'var(--color-text-muted)', height: 40 }}>
                  <th style={{ padding: '8px 12px' }}>Date</th>
                  <th style={{ padding: '8px 12px' }}>Role</th>
                  <th style={{ padding: '8px 12px' }}>Company</th>
                  <th style={{ padding: '8px 12px' }}>Status</th>
                  <th style={{ padding: '8px 12px' }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id} style={{ borderBottom: '1px solid var(--color-border)', height: 64 }}>
                    <td className="data-number" style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>
                      {app.appliedDate}
                    </td>
                    <td style={{ padding: '8px 12px', fontWeight: 600 }}>{app.jobTitle}</td>
                    <td style={{ padding: '8px 12px' }}>{app.companyName}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-border)',
                            background: app.status === 'OFFER' ? '#eefdec' : app.status === 'REJECTED' ? '#fdeeea' : 'var(--color-surface)',
                            fontWeight: 600,
                            color: app.status === 'OFFER' ? 'var(--color-success)' : app.status === 'REJECTED' ? 'var(--color-danger)' : 'var(--color-text)',
                          }}
                        >
                          <option value="APPLIED">Applied</option>
                          <option value="INTERVIEWING">Interviewing</option>
                          <option value="OFFER">Offer</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                        {app.status === 'REJECTED' && (
                          <select
                            value={app.rejectionStage || 'Resume Screen'}
                            onChange={(e) => handleRejectionStageChange(app.id, e.target.value)}
                            style={{
                              padding: '2px 6px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--color-border)',
                              fontSize: 11,
                              background: 'transparent',
                            }}
                          >
                            <option value="Resume Screen">Resume Screen</option>
                            <option value="Technical Round">Technical Round</option>
                            <option value="Behavioral Round">Behavioral Round</option>
                            <option value="Manager Round">Manager Round</option>
                          </select>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        type="text"
                        value={app.notes || ''}
                        onChange={(e) => handleNotesChange(app.id, e.target.value)}
                        placeholder="Add quick notes…"
                        style={{
                          width: '100%',
                          border: 'none',
                          background: 'transparent',
                          fontSize: 13,
                          padding: '4px',
                          borderBottom: '1px dashed transparent',
                        }}
                        onFocus={(e) => e.target.style.borderBottomColor = 'var(--color-border)'}
                        onBlur={(e) => e.target.style.borderBottomColor = 'transparent'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Log Application Form */}
        <form onSubmit={handleAdd} className="card">
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>Log Application</h3>

          <div className="field">
            <label>Job Title</label>
            <input
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Backend Engineer"
            />
          </div>

          <div className="field">
            <label>Company Name</label>
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Google"
            />
          </div>

          <div className="field">
            <label>Applied Date</label>
            <input
              type="date"
              required
              value={appliedDate}
              onChange={(e) => setAppliedDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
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
              <option value="APPLIED">Applied</option>
              <option value="INTERVIEWING">Interviewing</option>
              <option value="OFFER">Offer</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {status === 'REJECTED' && (
            <div className="field">
              <label>Rejection Stage</label>
              <select
                value={rejectionStage}
                onChange={(e) => setRejectionStage(e.target.value)}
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
                <option value="Resume Screen">Resume Screen</option>
                <option value="Technical Round">Technical Round</option>
                <option value="Behavioral Round">Behavioral Round</option>
                <option value="Manager Round">Manager Round</option>
              </select>
            </div>
          )}

          <div className="field">
            <label>Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add links, salary info, etc. (optional)"
            />
          </div>

          <button className="btn btn-primary btn-block" type="submit">
            Log Application
          </button>
        </form>
      </div>
    </div>
  )
}
