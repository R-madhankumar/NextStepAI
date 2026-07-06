import type { FeedbackMessage } from "../../types/interview";

interface Props {
  feedback: FeedbackMessage;
  wasSpoken?: boolean;
  onRepeat?: () => void;
  muted?: boolean;
}

function scoreTier(score: number): string {
  if (score >= 80) return "great";
  if (score >= 55) return "solid";
  return "rough";
}

export function FeedbackCard({
  feedback,
  wasSpoken = false,
  onRepeat,
  muted = false,
}: Props) {
  return (
    <div className="row row-center">
      <div className="bubble-wrapper bubble-wrapper--center">

        <div className={`feedback-card tier-${scoreTier(feedback.score)}`}>
          <div className="feedback-score">
            <span className="feedback-score-number">{feedback.score}</span>
            <span className="feedback-score-label">/ 100</span>
          </div>
          <div className="feedback-lines">
            <p className="feedback-good">{feedback.whatWasGood}</p>
            <p className="feedback-improve">{feedback.oneThingToImprove}</p>
            <p className="feedback-encouragement">{feedback.encouragement}</p>
          </div>
          {wasSpoken && (
            <span className="spoken-badge spoken-badge--feedback" title="Read aloud">
              🔊
            </span>
          )}
        </div>

        {/* Repeat button — one per feedback card */}
        {!muted && onRepeat && (
          <button
            type="button"
            className="btn-repeat btn-repeat--center"
            onClick={onRepeat}
            aria-label="Repeat feedback"
            title="Replay this feedback"
          >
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
