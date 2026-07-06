import type { QuestionType } from "../../types/interview";

interface Props {
  text: string;
  questionType: QuestionType;
  wasSpoken?: boolean;
  /** Called when user taps the repeat button — parent decides what to speak */
  onRepeat?: () => void;
  /** Whether audio is muted globally — hides the repeat button */
  muted?: boolean;
}

const LABELS: Record<QuestionType, string> = {
  technical:     "Technical",
  behavioral:    "Behavioral",
  "role-specific": "Role-specific",
  "follow-up":   "Follow-up",
};

export function QuestionBubble({
  text,
  questionType,
  wasSpoken = false,
  onRepeat,
  muted = false,
}: Props) {
  return (
    <div className="row row-left">
      <div className="avatar avatar-interviewer">IN</div>

      <div className="bubble-wrapper">
        <div className="bubble bubble-question">
          <div className="bubble-question-header">
            <span className="tag">{LABELS[questionType] ?? questionType}</span>
            {wasSpoken && (
              <span className="spoken-badge" title="Read aloud">🔊</span>
            )}
          </div>
          <p>{text}</p>
        </div>

        {/* Repeat button — one per bubble, shown only when audio is enabled */}
        {!muted && onRepeat && (
          <button
            type="button"
            className="btn-repeat"
            onClick={onRepeat}
            aria-label="Repeat question"
            title="Replay this question"
          >
            {/* Static SVG repeat/play icon — no animation */}
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Replay
          </button>
        )}
      </div>
    </div>
  );
}
