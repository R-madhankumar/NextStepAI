interface Props {
  text: string;
  wasSpoken?: boolean;
  isLive?: boolean;
}

/**
 * Answer bubble in the interview chat.
 *
 * wasSpoken — shows a mic icon badge to indicate the answer was spoken, not typed
 * isLive    — shows a pulsing dot while STT is still transcribing (partial result)
 */
export function AnswerBubble({ text, wasSpoken = false, isLive = false }: Props) {
  return (
    <div className="row row-right">
      <div className={`bubble bubble-answer${isLive ? " bubble-answer-live" : ""}`}>
        {wasSpoken && (
          <span className="answer-mic-badge" title="Spoken answer">
            🎤
          </span>
        )}
        <p>
          {text}
          {isLive && <span className="live-dot" aria-label="transcribing" />}
        </p>
      </div>
      <div className="avatar avatar-you">YOU</div>
    </div>
  );
}
