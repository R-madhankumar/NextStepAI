import React from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/common/Navbar'

const FEATURES = [
  {
    step: '01',
    title: 'Find your path',
    desc: 'Tell us your skills, interests, and values. Get 5 scored career matches with honest reasoning — not generic advice.',
  },
  {
    step: '02',
    title: 'Close the gap',
    desc: 'Upload your resume for an ATS score and a clear list of exactly what to learn next.',
  },
  {
    step: '03',
    title: 'Build the roadmap',
    desc: 'A phased learning plan with real milestones, not just a pile of course links.',
  },
  {
    step: '04',
    title: 'Practice the interview',
    desc: 'Live mock interviews with adaptive follow-up questions and scored feedback, like a real hiring manager.',
  },
]

export const LandingPage: React.FC = () => {
  return (
    <div>
      <Navbar />

      {/* Hero: the ascent, made literal in the layout */}
      <section className="container" style={{ paddingTop: 88, paddingBottom: 64 }}>
        <div className="eyebrow">AI career mentor</div>
        <h1 style={{ fontSize: 56, maxWidth: 720, marginTop: 16, lineHeight: 1.08 }}>
          Every career is a staircase.
          <br />
          <span style={{ color: 'var(--color-orange-500)' }}>We help you find the next step.</span>
        </h1>
        <p style={{ fontSize: 18, maxWidth: 560, marginTop: 20 }}>
          NextStep AI combines career matching, resume analysis, and real-time
          interview coaching into one platform — so you always know exactly
          what to do next.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
          <Link to="/register" className="btn btn-primary">Start your climb</Link>
          <Link to="/login" className="btn btn-secondary">I have an account</Link>
        </div>

        <div className="step-divider" style={{ marginTop: 64 }}>
          <span></span><span></span><span></span><span></span><span></span>
        </div>
      </section>

      {/* Features laid out AS an ascending staircase */}
      <section className="container" style={{ paddingBottom: 100 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
          {FEATURES.map((f, i) => (
            <div
              key={f.step}
              className="card"
              style={{
                marginTop: i * 28,
                borderTop: '3px solid var(--color-orange-500)',
              }}
            >
              <div className="eyebrow">{f.step}</div>
              <h3 style={{ fontSize: 19, marginTop: 10 }}>{f.title}</h3>
              <p style={{ fontSize: 14, marginTop: 8 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--color-border)', padding: '28px 0' }}>
        <div className="container" style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
          NextStep AI — built for career explorers, one step at a time.
        </div>
      </footer>
    </div>
  )
}
