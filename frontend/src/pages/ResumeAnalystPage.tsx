import React, { useState, useRef } from 'react'
import { resumeService, FullResumeReport, AtsReport, SkillGapReport, ResumeInterviewQuestionSet } from '../services/resumeService'

type TabType = 'ats' | 'skills' | 'interview'

export const ResumeAnalystPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null)
  // targetRole removed — AI auto-detects from resume content
  const [loading, setLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  
  // Results state
  const [activeTab, setActiveTab] = useState<TabType>('ats')
  const [report, setReport] = useState<FullResumeReport | null>(null)
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({})

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0])
    }
  }

  const handleUploadAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    setLoading(true)
    setError(null)
    setReport(null)
    setFlippedCards({})

    try {
      setStatusMessage('Parsing resume — AI is detecting your role and skills…')
      // Pass empty string for targetRole — backend auto-detects it from resume content
      const resume = await resumeService.upload(file, '')

      setStatusMessage(`Detected role: ${resume.targetRole || 'detecting…'} — Running ATS scan (Step 1/3)…`)
      await resumeService.scanAts(resume.id)

      setStatusMessage('Mapping skill gaps & finding specific courses (Step 2/3)…')
      await resumeService.analyzeSkillGaps(resume.id)

      setStatusMessage('Generating resume-specific interview questions (Step 3/3)…')
      await resumeService.generateQuestions(resume.id)

      setStatusMessage('Assembling your full report…')
      const fullReport = await resumeService.getFullReport(resume.id)
      setReport(fullReport)
      setActiveTab('ats')
    } catch (err: any) {
      console.error(err)
      setError(err?.response?.data?.error || 'An error occurred during resume analysis. Please try again.')
    } finally {
      setLoading(false)
      setStatusMessage('')
    }
  }

  const toggleCardFlip = (index: number) => {
    setFlippedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  const getPriorityStyle = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' }
      case 'medium':
        return { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' }
      default:
        return { bg: '#e0f2fe', text: '#075985', border: '#7dd3fc' }
    }
  }

  const getTypeStyle = (type: string) => {
    switch (type.toLowerCase()) {
      case 'technical':
        return { bg: '#e0f2fe', text: '#0369a1' }
      case 'behavioral':
        return { bg: '#dcfce7', text: '#15803d' }
      case 'clarifying':
        return { bg: '#fef3c7', text: '#a16207' }
      default:
        return { bg: '#f3e8ff', text: '#6b21a8' } // red-flag-probe
    }
  }

  return (
    <div>
      <div className="container" style={{ paddingTop: 40, paddingBottom: 100 }}>
        <div className="eyebrow">Agent 2: Resume Analyst</div>
        <h1 style={{ fontSize: 32, marginTop: 8 }}>Resume ATS Scanner & Interview Coach</h1>
        <p style={{ marginTop: 6, maxWidth: 680 }}>
          Upload your resume to evaluate keyword match scores, formatting parseability, 
          learning recommendations to close skill gaps, and interview prep questions generated from your specific details.
        </p>

        {/* Staircase Step Divider */}
        <div className="step-divider" style={{ marginTop: 24, marginBottom: 32 }}>
          <span></span><span></span><span></span><span></span><span></span>
        </div>

        {/* Upload form / Loading indicators */}
        {!report && !loading && (
          <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
            <form onSubmit={handleUploadAndAnalyze}>
              {error && <div className="error-banner">{error}</div>}

              <div style={{ background: 'var(--color-orange-50)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '14px 18px', marginBottom: 20, fontSize: 14 }}>
                <strong>🤖 AI-powered role detection</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
                  Just upload your resume — the AI will automatically detect the best-fit role,
                  run an ATS scan, identify skill gaps, and generate interview questions tailored to your background.
                </p>
              </div>

              <div className="field">
                <label>Upload Resume (PDF or DOCX)</label>
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '40px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: 'var(--color-orange-50)',
                    transition: 'border-color 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-orange-500)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.docx,.txt"
                    style={{ display: 'none' }}
                  />
                  <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
                  {file ? (
                    <div>
                      <strong style={{ color: 'var(--color-orange-600)' }}>{file.name}</strong>
                      <p style={{ fontSize: 13, marginTop: 4 }}>Click or drag to replace</p>
                    </div>
                  ) : (
                    <div>
                      <strong>Drag and drop your resume file here</strong>
                      <p style={{ fontSize: 13, marginTop: 4, color: 'var(--color-text-muted)' }}>
                        Supports PDF, DOCX or TXT (Max 10MB)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={!file}
                style={{ marginTop: 24 }}
              >
                Analyze My Resume
              </button>
            </form>
          </div>
        )}

        {/* Loading Progress State */}
        {loading && (
          <div className="card" style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center', padding: '40px 28px' }}>
            <div className="spinner" style={{
              width: 50,
              height: 50,
              border: '4px solid var(--color-orange-100)',
              borderTopColor: 'var(--color-orange-500)',
              borderRadius: '50%',
              margin: '0 auto 24px auto',
              animation: 'spin 1s linear infinite'
            }}></div>
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <h3 style={{ fontSize: 18, marginBottom: 8 }}>Analyzing Resume Details</h3>
            <p style={{ fontSize: 14, color: 'var(--color-orange-600)', fontWeight: 600 }}>{statusMessage}</p>
          </div>
        )}

        {/* Report Output Results */}
        {report && (
          <div>
            {/* Report Header info */}
            <div className="card" style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <span className="eyebrow">Analysis Complete</span>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>{report.resume.fileName}</h2>
                <p style={{ fontSize: 14 }}>Scanned against target role: <strong style={{ color: 'var(--color-orange-600)' }}>{report.resume.targetRole}</strong></p>
              </div>
              <button className="btn btn-secondary" onClick={() => setReport(null)}>
                Upload another resume
              </button>
            </div>

            {/* Tab navigation headers */}
            <div style={{ display: 'flex', borderBottom: '2px solid var(--color-border)', marginBottom: 28 }}>
              <button
                onClick={() => setActiveTab('ats')}
                style={{
                  padding: '12px 24px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === 'ats' ? '3px solid var(--color-orange-500)' : '3px solid transparent',
                  fontWeight: 600,
                  color: activeTab === 'ats' ? 'var(--color-orange-600)' : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  fontSize: 16,
                }}
              >
                1. ATS Score & Keywords
              </button>
              <button
                onClick={() => setActiveTab('skills')}
                style={{
                  padding: '12px 24px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === 'skills' ? '3px solid var(--color-orange-500)' : '3px solid transparent',
                  fontWeight: 600,
                  color: activeTab === 'skills' ? 'var(--color-orange-600)' : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  fontSize: 16,
                }}
              >
                2. Skill Gaps & Resources
              </button>
              <button
                onClick={() => setActiveTab('interview')}
                style={{
                  padding: '12px 24px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === 'interview' ? '3px solid var(--color-orange-500)' : '3px solid transparent',
                  fontWeight: 600,
                  color: activeTab === 'interview' ? 'var(--color-orange-600)' : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  fontSize: 16,
                }}
              >
                3. Resume-Based Interview Prep
              </button>
            </div>

            {/* TAB 1: ATS REPORT VIEW */}
            {activeTab === 'ats' && report.atsReport && (
              <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 32 }}>
                <div>
                  {/* Circle Score Gauge */}
                  <div className="card" style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div className="eyebrow">ATS Score</div>
                    <div style={{ position: 'relative', width: 140, height: 140, margin: '20px auto 12px auto' }}>
                      {/* Circular Gauge svg */}
                      <svg width="140" height="140" viewBox="0 0 140 140">
                        <circle cx="70" cy="70" r="60" fill="none" stroke="var(--color-border)" strokeWidth="10" />
                        <circle
                          cx="70"
                          cy="70"
                          r="60"
                          fill="none"
                          stroke="var(--color-orange-500)"
                          strokeWidth="10"
                          strokeDasharray={2 * Math.PI * 60}
                          strokeDashoffset={2 * Math.PI * 60 * (1 - report.atsReport.atsScore / 100)}
                          strokeLinecap="round"
                          transform="rotate(-90 70 70)"
                        />
                      </svg>
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'column',
                      }}>
                        <span className="data-number" style={{ fontSize: 36, color: 'var(--color-text)' }}>
                          {report.atsReport.atsScore}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                          out of 100
                        </span>
                      </div>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                      Based on keyword match density, formatting checklist, and human readability.
                    </p>
                  </div>

                  {/* Formatting warnings list */}
                  {report.atsReport.formattingIssues.length > 0 && (
                    <div className="card" style={{ borderTop: '3px solid var(--color-danger)' }}>
                      <div className="eyebrow" style={{ color: 'var(--color-danger)' }}>Formatting Warnings</div>
                      <ul style={{ paddingLeft: 18, marginTop: 10, fontSize: 13, color: 'var(--color-text)' }}>
                        {report.atsReport.formattingIssues.map((issue, idx) => (
                          <li key={idx} style={{ marginBottom: 6 }}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div>
                  {/* Keywords density match */}
                  <div className="card" style={{ marginBottom: 28 }}>
                    <div className="eyebrow">Keyword Match Analysis</div>
                    
                    <h3 style={{ fontSize: 15, marginTop: 16, marginBottom: 8, color: 'var(--color-success)' }}>
                      Matched Keywords ({report.atsReport.matchedKeywords.length})
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                      {report.atsReport.matchedKeywords.length > 0 ? (
                        report.atsReport.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            style={{
                              background: '#dcfce7',
                              color: '#15803d',
                              padding: '5px 12px',
                              borderRadius: 999,
                              fontSize: 13,
                              fontWeight: 500,
                            }}
                          >
                            ✓ {kw}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No keywords matched.</span>
                      )}
                    </div>

                    <h3 style={{ fontSize: 15, marginBottom: 8, color: 'var(--color-orange-600)' }}>
                      Missing Target Keywords ({report.atsReport.missingKeywords.length})
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {report.atsReport.missingKeywords.length > 0 ? (
                        report.atsReport.missingKeywords.map((kw) => (
                          <span
                            key={kw}
                            style={{
                              background: 'var(--color-orange-50)',
                              color: 'var(--color-orange-600)',
                              border: '1px solid var(--color-border)',
                              padding: '5px 12px',
                              borderRadius: 999,
                              fontSize: 13,
                              fontWeight: 500,
                            }}
                          >
                            + {kw}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No missing keywords identified! Excellent keyword density.</span>
                      )}
                    </div>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>
                    <div className="card" style={{ borderLeft: '4px solid var(--color-success)' }}>
                      <div className="eyebrow" style={{ color: 'var(--color-success)' }}>Strengths</div>
                      <ul style={{ paddingLeft: 18, marginTop: 10, fontSize: 14 }}>
                        {report.atsReport.strengths.map((str, idx) => (
                          <li key={idx} style={{ marginBottom: 6 }}>{str}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="card" style={{ borderLeft: '4px solid var(--color-orange-500)' }}>
                      <div className="eyebrow" style={{ color: 'var(--color-orange-600)' }}>Weaknesses</div>
                      <ul style={{ paddingLeft: 18, marginTop: 10, fontSize: 14 }}>
                        {report.atsReport.weaknesses.map((weak, idx) => (
                          <li key={idx} style={{ marginBottom: 6 }}>{weak}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Section-by-section Feedback */}
                  <div className="card">
                    <div className="eyebrow">Section-by-Section Recommendations</div>
                    <div style={{ marginTop: 16 }}>
                      <div style={{ marginBottom: 12 }}>
                        <strong>Summary Statement:</strong>
                        <p style={{ fontSize: 14, marginTop: 4 }}>{report.atsReport.sectionFeedback.summary}</p>
                      </div>
                      <div style={{ marginBottom: 12, borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                        <strong>Work Experience:</strong>
                        <p style={{ fontSize: 14, marginTop: 4 }}>{report.atsReport.sectionFeedback.experience}</p>
                      </div>
                      <div style={{ marginBottom: 12, borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                        <strong>Skills & Technologies:</strong>
                        <p style={{ fontSize: 14, marginTop: 4 }}>{report.atsReport.sectionFeedback.skills}</p>
                      </div>
                      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                        <strong>Education & Credentials:</strong>
                        <p style={{ fontSize: 14, marginTop: 4 }}>{report.atsReport.sectionFeedback.education}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SKILL GAP & LEARNING VIEW */}
            {activeTab === 'skills' && (
              <div>
                {!report.skillGapReport ? (
                  <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
                    <h3 style={{ fontSize: 18, marginBottom: 8 }}>Skill Gap Report Not Available</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                      The skill gap analysis did not complete for this resume. Try uploading and analyzing again.
                    </p>
                  </div>
                ) : !report.skillGapReport.skillGaps || report.skillGapReport.skillGaps.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '48px 24px', borderTop: '4px solid var(--color-success)' }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
                    <h3 style={{ fontSize: 18, marginBottom: 8 }}>No Skill Gaps Found</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                      Your resume covers everything expected for this role. Keep it up!
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="card" style={{ marginBottom: 28 }}>
                      <div className="eyebrow">Skills Mapping Overview</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginTop: 16 }}>
                        <div>
                          <h4 style={{ fontSize: 14, color: 'var(--color-text-muted)', marginBottom: 10 }}>Extracted Skills</h4>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {report.skillGapReport.currentSkills.map((sk) => (
                              <span key={sk} style={{ background: 'var(--color-orange-50)', padding: '4px 10px', borderRadius: 6, fontSize: 13, border: '1px solid var(--color-border)' }}>
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 style={{ fontSize: 14, color: 'var(--color-text-muted)', marginBottom: 10 }}>Required for Target Role</h4>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {report.skillGapReport.requiredSkillsForRole.map((sk) => (
                              <span key={sk} style={{ background: '#f1f5f9', padding: '4px 10px', borderRadius: 6, fontSize: 13 }}>
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="eyebrow" style={{ marginBottom: 16 }}>Prioritized Gaps & Learning Resources</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
                      {report.skillGapReport.skillGaps.map((gap, idx) => {
                        const pstyle = getPriorityStyle(gap.priority)
                        return (
                          <div key={idx} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                <h3 style={{ fontSize: 18 }}>{gap.skill}</h3>
                                <span style={{ background: pstyle.bg, color: pstyle.text, border: `1.5px solid ${pstyle.border}`, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                                  {gap.priority}
                                </span>
                              </div>
                              <p style={{ fontSize: 14, color: 'var(--color-text)', marginBottom: 12 }}>{gap.whyItMatters}</p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>
                                <span>⏱️</span>
                                <span>Est. Time: <strong>{gap.estimatedTimeToLearn}</strong></span>
                              </div>
                            </div>
                            <div>
                              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 14 }}>
                                <span className="eyebrow" style={{ fontSize: 10, display: 'block', marginBottom: 8 }}>Recommended Resources</span>
                                {gap.recommendedResources.map((res, rIdx) => (
                                  <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--color-orange-50)', borderRadius: 'var(--radius-sm)', marginBottom: 6, fontSize: 13 }}>
                                    <div>
                                      <strong style={{ display: 'block', fontSize: 13 }}>{res.title}</strong>
                                      <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{res.platform} · {res.type}</span>
                                    </div>
                                    <a href={`https://www.google.com/search?q=${encodeURIComponent(res.title + ' ' + res.platform)}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 11 }}>
                                      Find
                                    </a>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: INTERVIEW PREP — 3-COLUMN Easy / Medium / Hard */}
            {activeTab === 'interview' && (
              <div>
                {!report.interviewQuestionSet || !report.interviewQuestionSet.questions || report.interviewQuestionSet.questions.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
                    <h3 style={{ fontSize: 18, marginBottom: 8 }}>Interview Prep Not Available</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>Try re-analyzing your resume.</p>
                  </div>
                ) : (() => {
                  const allQ = report.interviewQuestionSet.questions
                  const easy   = allQ.filter(q => q.difficulty === 'easy'   || (!q.difficulty && allQ.indexOf(q) < 5))
                  const medium = allQ.filter(q => q.difficulty === 'medium' || (!q.difficulty && allQ.indexOf(q) >= 5 && allQ.indexOf(q) < 10))
                  const hard   = allQ.filter(q => q.difficulty === 'hard'   || (!q.difficulty && allQ.indexOf(q) >= 10))

                  const DifficultyColumn = ({ label, questions, color, bg }: { label: string; questions: typeof allQ; color: string; bg: string }) => (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                        <span style={{ background: bg, color, padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                          {label}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{questions.length} questions</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {questions.map((q, idx) => {
                          const key = `${label}-${idx}`
                          const isFlipped = !!flippedCards[parseInt(key.replace(/\D/g, '')) + (label === 'medium' ? 100 : label === 'hard' ? 200 : 0)]
                          const flipKey = (label === 'easy' ? 0 : label === 'medium' ? 100 : 200) + idx
                          const typeStyle = getTypeStyle(q.type)
                          return (
                            <div
                              key={key}
                              onClick={() => toggleCardFlip(flipKey)}
                              style={{ perspective: 1000, cursor: 'pointer', height: 220, position: 'relative' }}
                            >
                              <div style={{
                                width: '100%', height: '100%', position: 'absolute',
                                transformStyle: 'preserve-3d',
                                transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                                transform: flippedCards[flipKey] ? 'rotateY(180deg)' : 'none',
                              }}>
                                {/* Front */}
                                <div className="card" style={{
                                  position: 'absolute', width: '100%', height: '100%',
                                  backfaceVisibility: 'hidden', display: 'flex',
                                  flexDirection: 'column', justifyContent: 'space-between',
                                  padding: 18, overflow: 'hidden',
                                }}>
                                  <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                      <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Q{idx + 1}</span>
                                      <span style={{ background: typeStyle.bg, color: typeStyle.text, padding: '2px 7px', borderRadius: 4, fontSize: 10, fontWeight: 600, textTransform: 'capitalize' }}>
                                        {q.type.replace('-', ' ')}
                                      </span>
                                    </div>
                                    <p style={{ fontSize: 14, color: 'var(--color-text)', fontWeight: 500, lineHeight: 1.4, margin: 0 }}>
                                      "{q.question}"
                                    </p>
                                  </div>
                                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 8, marginTop: 8 }}>
                                    <span style={{ fontSize: 10, color: 'var(--color-text-muted)', display: 'block' }}>Based on:</span>
                                    <span style={{ fontSize: 11, fontStyle: 'italic', color: color, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {q.basedOn}
                                    </span>
                                    <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4, display: 'block' }}>Tap to see what a good answer covers →</span>
                                  </div>
                                </div>
                                {/* Back */}
                                <div className="card" style={{
                                  position: 'absolute', width: '100%', height: '100%',
                                  backfaceVisibility: 'hidden', transform: 'rotateY(180deg)',
                                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                                  padding: 18, background: bg, border: `1px solid ${color}22`,
                                }}>
                                  <div>
                                    <div style={{ fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Good answer covers:</div>
                                    <p style={{ fontSize: 13, color: 'var(--color-text)', lineHeight: 1.5, margin: 0 }}>
                                      {q.whatAGoodAnswerIncludes}
                                    </p>
                                  </div>
                                  <span style={{ fontSize: 10, color: 'var(--color-text-muted)', textAlign: 'center' }}>Tap to flip back</span>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )

                  return (
                    <div>
                      <div className="card" style={{ marginBottom: 28 }}>
                        <div className="eyebrow">Resume-Specific Interview Prep</div>
                        <p style={{ marginTop: 8, fontSize: 14, color: 'var(--color-text-muted)' }}>
                          Every question below is generated from your actual resume — no generic templates.
                          Questions are grouped by difficulty. Tap any card to see what a strong answer looks like.
                        </p>
                        <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--color-orange-50)', borderRadius: 8, fontSize: 13 }}>
                          <strong>Detected role:</strong>{' '}
                          <span style={{ color: 'var(--color-orange-600)' }}>{report.resume.targetRole}</span>
                          {' '}— {allQ.length} questions generated across Easy / Medium / Hard
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
                        <DifficultyColumn label="Easy"   questions={easy}   color="#15803d" bg="#dcfce7" />
                        <DifficultyColumn label="Medium" questions={medium} color="#92400e" bg="#fef3c7" />
                        <DifficultyColumn label="Hard"   questions={hard}   color="#6b21a8" bg="#f3e8ff" />
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
