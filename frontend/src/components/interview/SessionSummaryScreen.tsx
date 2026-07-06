import type { SessionSummary } from "../../types/interview";

interface Props {
  summary: SessionSummary;
  onRestart: () => void;
}

export function SessionSummaryScreen({ summary, onRestart }: Props) {
  return (
    <div className="summary-card">
      <p className="setup-eyebrow">Session complete</p>
      <div className="summary-score">
        <span className="summary-score-number">{summary.overallScore}</span>
        <span className="summary-score-label">overall</span>
      </div>

      <div className="summary-row">
        <span className="summary-label">Top strength</span>
        <p>{summary.topStrength}</p>
      </div>
      <div className="summary-row">
        <span className="summary-label">Work on this next</span>
        <p>{summary.topAreaToWorkOn}</p>
      </div>
      <div className="summary-row">
        <span className="summary-label">Next step</span>
        <p>{summary.nextStepSuggestion}</p>
      </div>

      <button className="btn-primary" onClick={onRestart}>
        Practice again
      </button>
    </div>
  );
}
