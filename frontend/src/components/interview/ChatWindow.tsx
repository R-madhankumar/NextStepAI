import { useEffect, useRef } from "react";
import type { ChatItem } from "../../types/interview";
import { QuestionBubble } from "./QuestionBubble";
import { AnswerBubble }   from "./AnswerBubble";
import { FeedbackCard }   from "./FeedbackCard";
import { ErrorBubble }    from "./ErrorBubble";
import { TypingIndicator } from "./TypingIndicator";

interface Props {
  items: ChatItem[];
  showTyping: boolean;
  /**
   * Map of item.id → repeat callback.
   * Supplied by InterviewPage for question and feedback items.
   * When muted is true the repeat buttons are hidden — the map can still be
   * passed, it just won't be shown.
   */
  repeatCallbacks?: Record<string, () => void>;
  /** Whether auto-speak / repeat is globally muted */
  muted?: boolean;
}

export function ChatWindow({
  items,
  showTyping,
  repeatCallbacks = {},
  muted = false,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [items, showTyping]);

  return (
    <div className="chat-window">
      {items.map((item) => {
        switch (item.kind) {
          case "question":
            return (
              <QuestionBubble
                key={item.id}
                text={item.text}
                questionType={item.questionType}
                wasSpoken={item.wasSpoken}
                onRepeat={repeatCallbacks[item.id]}
                muted={muted}
              />
            );
          case "answer":
            return (
              <AnswerBubble
                key={item.id}
                text={item.text}
                wasSpoken={item.wasSpoken}
                isLive={item.isLive}
              />
            );
          case "feedback":
            return (
              <FeedbackCard
                key={item.id}
                feedback={item.feedback}
                wasSpoken={item.wasSpoken}
                onRepeat={repeatCallbacks[item.id]}
                muted={muted}
              />
            );
          case "error":
            return <ErrorBubble key={item.id} message={item.message} />;
          default:
            return null;
        }
      })}
      {showTyping && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
}
