import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInterviewSession } from "../hooks/useInterviewSession";
import { useSpeechSynthesis }  from "../hooks/useSpeechSynthesis";
import { ChatWindow }          from "../components/interview/ChatWindow";
import { AnswerInput }         from "../components/interview/AnswerInput";
import { SessionSummaryScreen } from "../components/interview/SessionSummaryScreen";
import { resumeService }       from "../services/resumeService";
import type { Resume }         from "../services/resumeService";
import type { StartInterviewRequest } from "../types/interview";
import "../styles/interview.css";

// ── Popular roles for the role-based mode ──────────────────────────────────
const POPULAR_ROLES = [
  "Frontend Engineer", "Backend Engineer", "Full-Stack Engineer",
  "Data Scientist", "Machine Learning Engineer", "DevOps Engineer",
  "Product Manager", "UX Designer", "Data Analyst", "Cloud Architect",
  "iOS Developer", "Android Developer", "QA Engineer", "Cybersecurity Analyst",
];
const LEVELS       = ["Intern", "Junior", "Mid-level", "Senior"];
const COMPANY_TYPES = ["Startup", "Mid-size company", "Big Tech"];

type InterviewMode = "pick" | "resume" | "role";

/** The mode-selection screen shown before the interview starts. */
function ModePickerScreen({
  onSelectMode,
  disabled,
}: {
  onSelectMode: (mode: "resume" | "role") => void;
  disabled: boolean;
}) {
  return (
    <div className="setup-card" style={{ maxWidth: 560, width: "100%" }}>
      <p className="setup-eyebrow">Mock Interview</p>
      <h2 className="setup-title">How would you like to practice?</h2>
      <p className="setup-subtitle">
        Choose how the AI should tailor its questions — from your actual resume,
        or by selecting a target role manually.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
        {/* Option A — Resume-based */}
        <button
          type="button"
          className="btn-primary"
          disabled={disabled}
          onClick={() => onSelectMode("resume")}
          style={{
            display: "flex", alignItems: "flex-start", gap: 16,
            padding: "18px 20px", borderRadius: 14, textAlign: "left",
            background: "var(--ink-panel)", border: "1px solid var(--hairline)",
            color: "var(--paper)", cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.5 : 1,
          }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>📄</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              Based on my resume
            </div>
            <div style={{ fontSize: 13, color: "var(--paper-dim)", fontWeight: 400 }}>
              AI reads your uploaded resume and asks questions tied to your actual
              projects, skills, and experience — the most realistic prep.
            </div>
          </div>
        </button>

        {/* Option B — Role-based */}
        <button
          type="button"
          className="btn-primary"
          disabled={disabled}
          onClick={() => onSelectMode("role")}
          style={{
            display: "flex", alignItems: "flex-start", gap: 16,
            padding: "18px 20px", borderRadius: 14, textAlign: "left",
            background: "var(--ink-panel)", border: "1px solid var(--hairline)",
            color: "var(--paper)", cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.5 : 1,
          }}
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>🎯</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              Based on a specific role
            </div>
            <div style={{ fontSize: 13, color: "var(--paper-dim)", fontWeight: 400 }}>
              Search or type any job title. Great for practicing for a role you
              haven't done yet, or when you don't have a resume uploaded.
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}

/** Resume-based setup: pick an uploaded resume, then set level + company. */
function ResumeSetupForm({
  onStart,
  onBack,
  disabled,
}: {
  onStart: (req: StartInterviewRequest & { resumeId?: string }) => void;
  onBack: () => void;
  disabled: boolean;
}) {
  const [resumes, setResumes]               = useState<Resume[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [level, setLevel]                   = useState(LEVELS[1]);
  const [companyType, setCompanyType]       = useState(COMPANY_TYPES[0]);
  const [error, setError]                   = useState<string | null>(null);

  useEffect(() => {
    resumeService.listResumes()
      .then((list) => { setResumes(list); if (list.length > 0) setSelectedResumeId(list[0].id); })
      .catch(() => setError("Could not load your resumes."))
      .finally(() => setLoadingResumes(false));
  }, []);

  const selected = resumes.find((r) => r.id === selectedResumeId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId) return;
    onStart({
      role: selected?.targetRole || "Software Engineer",
      experienceLevel: level,
      companyType,
      resumeId: selectedResumeId,
    });
  };

  return (
    <form className="setup-card" onSubmit={handleSubmit} style={{ maxWidth: 520, width: "100%" }}>
      <button type="button" onClick={onBack}
        style={{ background: "none", border: "none", color: "var(--paper-dim)", cursor: "pointer", fontSize: 13, marginBottom: 8, padding: 0 }}>
        ← Back
      </button>
      <p className="setup-eyebrow">Resume-Based Interview</p>
      <h2 className="setup-title">Pick your resume.</h2>
      <p className="setup-subtitle">
        The AI will interview you based on what's written in the resume you select.
      </p>

      {error && <p style={{ color: "var(--rough)", fontSize: 13 }}>{error}</p>}

      {loadingResumes ? (
        <p style={{ color: "var(--paper-dim)", fontSize: 14 }}>Loading your resumes…</p>
      ) : resumes.length === 0 ? (
        <div style={{ background: "var(--ink-panel-raised)", borderRadius: 12, padding: "16px 18px", border: "1px solid var(--hairline)" }}>
          <p style={{ color: "var(--paper-dim)", fontSize: 14, margin: 0 }}>
            No resumes uploaded yet. Go to{" "}
            <a href="/resume-analyst" style={{ color: "var(--amber)" }}>Resume Analyst</a>{" "}
            to upload one first.
          </p>
        </div>
      ) : (
        <>
          <label className="setup-field">
            <span>Select resume</span>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fileName}
                  {r.targetRole ? ` — ${r.targetRole}` : ""}
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <div style={{ background: "var(--ink-panel-raised)", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "var(--paper-dim)", border: "1px solid var(--hairline)" }}>
              Detected role: <strong style={{ color: "var(--amber)" }}>{selected.targetRole || "Auto-detected"}</strong>
            </div>
          )}

          <label className="setup-field">
            <span>Experience level</span>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>

          <label className="setup-field">
            <span>Company type</span>
            <select value={companyType} onChange={(e) => setCompanyType(e.target.value)}>
              {COMPANY_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>

          <button type="submit" className="btn-primary" disabled={disabled || !selectedResumeId}>
            Start interview
          </button>
        </>
      )}
    </form>
  );
}

/** Role-based setup: searchable role input + popular suggestions. */
function RoleSetupForm({
  onStart,
  onBack,
  disabled,
}: {
  onStart: (req: StartInterviewRequest) => void;
  onBack: () => void;
  disabled: boolean;
}) {
  const [roleInput, setRoleInput]   = useState("");
  const [level, setLevel]           = useState(LEVELS[1]);
  const [companyType, setCompanyType] = useState(COMPANY_TYPES[0]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filtered = POPULAR_ROLES.filter(
    (r) => roleInput.trim() && r.toLowerCase().includes(roleInput.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const role = roleInput.trim();
    if (!role) return;
    onStart({ role, experienceLevel: level, companyType });
  };

  return (
    <form className="setup-card" onSubmit={handleSubmit} style={{ maxWidth: 520, width: "100%" }}>
      <button type="button" onClick={onBack}
        style={{ background: "none", border: "none", color: "var(--paper-dim)", cursor: "pointer", fontSize: 13, marginBottom: 8, padding: 0 }}>
        ← Back
      </button>
      <p className="setup-eyebrow">Role-Based Interview</p>
      <h2 className="setup-title">What role are you practicing for?</h2>
      <p className="setup-subtitle">
        Type any job title — we'll generate realistic questions for that role and
        experience level.
      </p>

      <label className="setup-field" style={{ position: "relative" }}>
        <span>Job role</span>
        <input
          type="text"
          placeholder="e.g. Backend Engineer, Data Scientist, UX Designer…"
          value={roleInput}
          onChange={(e) => { setRoleInput(e.target.value); setShowSuggestions(true); }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          autoComplete="off"
          style={{
            background: "var(--ink-panel-raised)", border: "1px solid var(--hairline)",
            borderRadius: 10, padding: "10px 12px", color: "var(--paper)",
            fontSize: 14, fontFamily: "var(--font-body)", width: "100%",
          }}
        />
        {showSuggestions && filtered.length > 0 && (
          <ul style={{
            position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
            background: "var(--ink-panel-raised)", border: "1px solid var(--hairline)",
            borderRadius: 10, listStyle: "none", margin: 0, padding: "6px 0",
            zIndex: 50, maxHeight: 220, overflowY: "auto",
            boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
          }}>
            {filtered.map((r) => (
              <li key={r}
                onMouseDown={() => { setRoleInput(r); setShowSuggestions(false); }}
                style={{
                  padding: "9px 16px", cursor: "pointer", fontSize: 14, color: "var(--paper)",
                  transition: "background 0.1s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(232,150,60,0.12)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {r}
              </li>
            ))}
          </ul>
        )}
      </label>

      {/* Popular suggestions */}
      <div>
        <span style={{ fontSize: 11, color: "var(--paper-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Popular
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {POPULAR_ROLES.slice(0, 8).map((r) => (
            <button key={r} type="button"
              onClick={() => setRoleInput(r)}
              style={{
                background: roleInput === r ? "var(--amber-soft)" : "var(--ink-panel-raised)",
                border: `1px solid ${roleInput === r ? "var(--amber)" : "var(--hairline)"}`,
                color: roleInput === r ? "var(--amber)" : "var(--paper-dim)",
                borderRadius: 8, padding: "5px 10px", fontSize: 12, cursor: "pointer",
                fontFamily: "var(--font-body)",
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <label className="setup-field">
        <span>Experience level</span>
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </label>

      <label className="setup-field">
        <span>Company type</span>
        <select value={companyType} onChange={(e) => setCompanyType(e.target.value)}>
          {COMPANY_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>

      <button type="submit" className="btn-primary" disabled={disabled || !roleInput.trim()}>
        Start interview
      </button>
    </form>
  );
}

// ── Main InterviewPage ──────────────────────────────────────────────────────
export function InterviewPage() {
  const {
    status, items, awaitingFeedback, canAnswer,
    sessionComplete, summary, connectionError,
    startInterview, submitAnswer, markLastAsSpoken,
  } = useInterviewSession();

  const synthesis = useSpeechSynthesis();

  const [mode, setMode]     = useState<InterviewMode>("pick");
  const [started, setStarted] = useState(false);
  const [muted, setMuted]   = useState(false);
  const [micActive, setMicActive] = useState(false);

  const prevItemCountRef = useRef(0);

  // Auto-speak new questions/feedback
  useEffect(() => {
    if (muted || items.length === 0) {
      prevItemCountRef.current = items.length;
      return;
    }
    if (items.length <= prevItemCountRef.current) return;
    prevItemCountRef.current = items.length;
    const latest = items[items.length - 1];
    if (latest.kind === "question") {
      synthesis.speak(latest.text);
      markLastAsSpoken("question");
    } else if (latest.kind === "feedback") {
      const fb = latest.feedback;
      const text = [fb.whatWasGood, fb.oneThingToImprove, fb.encouragement].filter(Boolean).join(". ");
      if (text.trim()) { synthesis.speak(text); markLastAsSpoken("feedback"); }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, muted]);

  useEffect(() => { if (muted) synthesis.stop(); }, [muted, synthesis]);
  useEffect(() => { if (micActive) synthesis.stop(); }, [micActive, synthesis]);

  const repeatCallbacks = useMemo(() => {
    const map: Record<string, () => void> = {};
    items.forEach((item) => {
      if (item.kind === "question") {
        map[item.id] = () => synthesis.speak(item.text);
      } else if (item.kind === "feedback") {
        const text = [item.feedback.whatWasGood, item.feedback.oneThingToImprove, item.feedback.encouragement]
          .filter(Boolean).join(". ");
        if (text.trim()) map[item.id] = () => synthesis.speak(text);
      }
    });
    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const handleSubmit = useCallback(
    (text: string) => { synthesis.stop(); submitAnswer(text, false); },
    [synthesis, submitAnswer]
  );

  const handleStart = useCallback(
    (request: StartInterviewRequest) => {
      if (startInterview(request)) {
        setStarted(true);
      }
    },
    [startInterview]
  );

  return (
    <div className="interview-page">
      {/* Header */}
      <header className="interview-header">
        <span className="brand">NextStep AI</span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {started && (
            <button
              type="button"
              className={`btn-mute${muted ? " btn-mute--muted" : ""}`}
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute AI voice" : "Mute AI voice"}
            >
              {muted ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                  <line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                </svg>
              )}
            </button>
          )}
          <span className={`status-pill status-${status}`}>{status}</span>
        </div>
      </header>

      <main className="interview-main">
        {connectionError && (
          <div className="interview-error-banner">⚠ {connectionError}</div>
        )}

        {!started ? (
          mode === "pick" ? (
            <ModePickerScreen
              onSelectMode={setMode}
              disabled={status !== "connected"}
            />
          ) : mode === "resume" ? (
            <ResumeSetupForm
              onStart={handleStart}
              onBack={() => setMode("pick")}
              disabled={status !== "connected"}
            />
          ) : (
            <RoleSetupForm
              onStart={handleStart}
              onBack={() => setMode("pick")}
              disabled={status !== "connected"}
            />
          )
        ) : sessionComplete && summary ? (
          <SessionSummaryScreen
            summary={summary}
            onRestart={() => { setStarted(false); setMode("pick"); synthesis.stop(); }}
          />
        ) : (
          <>
            <ChatWindow
              items={items}
              showTyping={awaitingFeedback}
              repeatCallbacks={repeatCallbacks}
              muted={muted}
            />
            <AnswerInput
              disabled={!canAnswer}
              onSubmit={handleSubmit}
              onListeningChange={setMicActive}
            />
          </>
        )}
      </main>
    </div>
  );
}
